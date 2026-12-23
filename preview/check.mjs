/** Starts the local version and answers Alma once, the way a person who just cloned this would. */
import { spawn } from "node:child_process";
const server = spawn("node", ["preview/server.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
const stop = (code, why) => {
  console.log(why);
  server.kill();
  process.exit(code);
};
setTimeout(() => stop(1, "The local version didn't answer in a minute."), 60_000);
server.on("exit", () => stop(1, "The local version stopped by itself."));
server.stdout.on("data", async (line) => {
  if (!String(line).includes("Preview:")) return;
  const call = async (name, args) => {
    const body = JSON.stringify({ kind: "mutation", name, args });
    return (await fetch("http://localhost:5199/__preview", { method: "POST", body })).json();
  };
  const { value } = await call("boards:startDemo", { lang: "en" });
  const said = {
    token: value.patientToken,
    topicIndex: 0,
    attempt: 1,
    text: "I shower like always",
    spoken: false,
  };
  const { value: heard, error } = await call("voice/talk:reply", said);
  if (heard?.outcome !== "misunderstood") stop(1, `It answered: ${JSON.stringify(error ?? heard)}`);
  stop(0, "The local version works.");
});
