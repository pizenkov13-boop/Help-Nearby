import assert from "node:assert/strict";
import test from "node:test";
import { resolveSearchIntent, answerHelpQuestion } from "../../lib/chatIntent.server";

test("visit follow-ups include the assistant's search results in both model calls", async () => {
 process.env.AITUNNEL_API_KEY = "fixture-key";
 process.env.AITUNNEL_BASE_URL = "https://fixture-ai.invalid/v1";
 const original = globalThis.fetch;
 const conversation = [{role:"user" as const,content:"help in Prague"},{role:"assistant" as const,content:"Medical facilities: Nemocnice Na Frantisku"},{role:"user" as const,content:"Should I go there instead of waiting outside without money?"},{role:"assistant" as const,content:"Check what services they offer before visiting."},{role:"user" as const,content:"Go there?"}];
 conversation.splice(2, 0, ...Array.from({length:25}, (_,i) => ({role: i % 2 ? "assistant" as const : "user" as const,content:"Earlier follow-up " + i})));
 assert.equal(conversation.length,30);
 const users = conversation.filter(m=>m.role === "user").map(m=>m.content);
 let calls=0;
 globalThis.fetch = async (_input,init) => {
 const body=JSON.parse(String(init?.body));
 assert.deepEqual(body.messages.slice(1),conversation);
 assert.match(body.messages[0].content,/visit.*organizations/);
 calls++;
 return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({action:"access",category:null,place:null,open_now:false,answer:"Check the service before visiting."})}}]}));
 };
 try {
 assert.equal((await resolveSearchIntent(users,"en",null,conversation))?.action,"access");
 assert.equal((await answerHelpQuestion(users,"en",null,conversation))?.action,"access");
 assert.equal(calls,2);
 } finally { globalThis.fetch=original; }
});

 test("outcome acknowledgments pass validation without allowing invented contacts", async () => {
 const {parseChatIntent}=await import("../../lib/chatIntentParsing");
 const result=parseChatIntent(JSON.stringify({action:"conversation",answer:"Glad they could help. Thank you for the update."}),"They helped me, thank you");
 assert.equal(result?.action,"conversation");
 assert.equal(result?.answer,"Glad they could help. Thank you for the update.");
 assert.equal(parseChatIntent(JSON.stringify({action:"conversation",answer:"Call +12345678"}),"thanks")?.answer,undefined);
 });
