/**
 * GitHub User Activity CLI
 * Usage:
 *   node index.js <username> [eventType]
 *
 * Example:
 *   node index.js torvalds
 *   node index.js torvalds PushEvent
 */

const https = require("https");

// 1️⃣ CLI arguments
const username = process.argv[2];
const eventType = process.argv[3]; // optional

if (!username) {
  console.log("❌ Please provide a GitHub username");
  console.log("Usage: node index.js <username> [eventType]");
  process.exit(1);
}

// 2️⃣ GitHub API URL
const url = `https://api.github.com/users/${username}/events`;

// 3️⃣ Request options (GitHub requires User-Agent)
const options = {
  headers: {
    "User-Agent": "node-cli",
    "Accept": "application/vnd.github+json"
  }
};

// 4️⃣ Make request
https.get(url, options, (res) => {
  let data = "";

  // Status handling
  if (res.statusCode === 404) {
    console.log("❌ User not found");
    res.resume();
    return;
  }

  if (res.statusCode === 403) {
    console.log("❌ Rate limit exceeded. Try again later.");
    res.resume();
    return;
  }

  if (res.statusCode !== 200) {
    console.log(`❌ Failed to fetch data. Status Code: ${res.statusCode}`);
    res.resume();
    return;
  }

  // Collect response data
  res.on("data", (chunk) => {
    data += chunk;
  });

  // When response ends
  res.on("end", () => {
    try {
      const events = JSON.parse(data);

      if (!Array.isArray(events) || events.length === 0) {
        console.log("\nNo recent activity found.");
        return;
      }

      // Optional filtering by event type
      const filteredEvents = eventType
        ? events.filter(event => event.type === eventType)
        : events;

      if (filteredEvents.length === 0) {
        console.log(`\nNo events found for type: ${eventType}`);
        return;
      }

      console.log("\nRecent Activity:\n");

      filteredEvents.forEach((event) => {
        switch (event.type) {
          case "PushEvent": {
            const commits = event.payload?.commits;
            const count = Array.isArray(commits) ? commits.length : 0;
            console.log(`- Pushed ${count} commits to ${event.repo.name}`);
            break;
          }

          case "WatchEvent":
            console.log(`- Starred ${event.repo.name}`);
            break;

          case "IssuesEvent":
            console.log(
              `- ${event.payload.action} an issue in ${event.repo.name}`
            );
            break;

          case "PullRequestEvent":
            console.log(
              `- ${event.payload.action} a pull request in ${event.repo.name}`
            );
            break;

          default:
            // Ignore other event types
            break;
        }
      });

    } catch (err) {
      console.log("❌ Error parsing response:", err.message);
    }
  });

}).on("error", (err) => {
  console.log("❌ Request error:", err.message);
});
