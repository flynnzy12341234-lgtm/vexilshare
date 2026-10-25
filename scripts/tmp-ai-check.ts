import { generateBrowserCode } from "@/lib/ai-code.server";

const request = new Request("http://localhost:8080/test");
const result = await generateBrowserCode(request, "a button that counts how many times you click it", "tools");
console.log("TITLE:", result.title);
console.log("DESC:", result.description);
console.log("CODE_LEN:", result.code.length);
console.log("STARTS_WITH:", result.code.slice(0, 60).replace(/\n/g, " "));
console.log("HAS_EXTERNAL:", /src\s*=\s*"http|href\s*=\s*"http|import\s+.*from\s+["']http/i.test(result.code));
