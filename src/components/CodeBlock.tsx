import { Fragment } from "react";
import Prism from "prismjs";
import { Highlight } from "prism-react-renderer";

import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-python";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-fsharp";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-ruby";
import "prismjs/components/prism-markup-templating";
import "prismjs/components/prism-php";
import "prismjs/components/prism-swift";
import "prismjs/components/prism-kotlin";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-json";
import "prismjs/components/prism-yaml";
import "prismjs/components/prism-markdown";
import "prismjs/components/prism-lua";
import "prismjs/components/prism-r";
import "prismjs/components/prism-dart";
import "prismjs/components/prism-scala";
import "prismjs/components/prism-perl";
import "prismjs/components/prism-haskell";
import "prismjs/components/prism-elixir";
import "prismjs/components/prism-erlang";
import "prismjs/components/prism-docker";
import "prismjs/components/prism-graphql";
import "prismjs/components/prism-objectivec";
import "prismjs/components/prism-powershell";
import "prismjs/components/prism-groovy";
import "prismjs/components/prism-julia";
import "prismjs/components/prism-matlab";
import "prismjs/components/prism-ini";
import "prismjs/components/prism-diff";
import "prismjs/components/prism-regex";
import "prismjs/components/prism-toml";

const LANGUAGE_ALIASES: Record<string, string> = {
  html: "markup",
  html5: "markup",
  xml: "markup",
  svg: "markup",
  vue: "markup",
  svelte: "markup",
  js: "javascript",
  node: "javascript",
  nodejs: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  py: "python",
  python3: "python",
  "c++": "cpp",
  "c#": "csharp",
  cs: "csharp",
  "f#": "fsharp",
  fs: "fsharp",
  golang: "go",
  rs: "rust",
  rb: "ruby",
  kt: "kotlin",
  kts: "kotlin",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  md: "markdown",
  postgres: "sql",
  postgresql: "sql",
  mysql: "sql",
  sqlite: "sql",
  "objective-c": "objectivec",
  objc: "objectivec",
  dockerfile: "docker",
  ps1: "powershell",
  text: "plaintext",
  txt: "plaintext",
  plain: "plaintext",
};

export function normalizeCodeLanguage(language: string) {
  const label = language.trim().toLowerCase().replace(/\s+/g, " ").replace(/\s*\([^)]*\)\s*$/, "");
  const withoutVersion = label.replace(/\s+(?:version\s+)?\d+(?:\.\d+)*$/, "");
  return LANGUAGE_ALIASES[label] ?? LANGUAGE_ALIASES[withoutVersion] ?? (Prism.languages[label] ? label : withoutVersion);
}

const noTheme = { plain: {}, styles: [] };

export function CodeBlock({ code, language, className = "" }: { code: string; language: string; className?: string }) {
  const normalizedLanguage = normalizeCodeLanguage(language);

  return (
    <Highlight prism={Prism} code={code} language={normalizedLanguage} theme={noTheme}>
      {({ tokens, getTokenProps }) => (
        <pre className={`code-block ${className}`} tabIndex={0}>
          <code className={`language-${normalizedLanguage}`}>
            {tokens.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {line.map((token, tokenIndex) => (
                  <span key={tokenIndex} {...getTokenProps({ token })} />
                ))}
                {lineIndex < tokens.length - 1 ? "\n" : null}
              </Fragment>
            ))}
          </code>
        </pre>
      )}
    </Highlight>
  );
}
