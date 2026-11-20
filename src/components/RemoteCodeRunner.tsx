import { useLang } from "@/lib/useLang";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { executeCode, getExecutionLanguages } from "@/lib/remote-code.functions";
import { executionOutput, matchExecutionLanguage, type ExecutionLanguage, type ExecutionResult } from "@/lib/remote-code";

export function RemoteCodeRunner({ code, language }: { code: string; language: string }) {
  const { t } = useLang();
  const loadLanguages = useServerFn(getExecutionLanguages);
  const execute = useServerFn(executeCode);
  const [languages, setLanguages] = useState<ExecutionLanguage[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [stdin, setStdin] = useState("");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadLanguages().then((available) => {
      if (!active) return;
      setLanguages(available);
      setSelected(matchExecutionLanguage(available, language));
    }).catch(() => {
      if (active) setError(t("runner.loadError"));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [language, loadLanguages, reload]);

  async function run() {
    if (selected === null || running) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      setResult(await execute({ data: { languageId: selected, code, stdin } }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("runner.execFailed"));
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="mt-6 space-y-4" aria-label={t("runner.sectionLabel")}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 space-y-2 text-sm">
          <span>{t("runner.language")}</span>
          <select aria-label={t("runner.language")} className="field" disabled={loading || running} value={selected ?? ""} onChange={(event) => { setSelected(Number(event.target.value)); setResult(null); }}>
            <option value="" disabled>{loading ? t("runner.loadingLangs") : t("runner.chooseLang")}</option>
            {languages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <Button onClick={run} disabled={loading || running || selected === null}><Play />{running ? t("runner.running") : result ? t("runner.runAgain") : t("runner.runCode")}</Button>
      </div>
      {!loading && selected === null && languages.length > 0 && <p className="text-sm text-muted-foreground">{t("runner.noRuntime", { language })}</p>}
      <label className="block space-y-2 text-sm">
        <span>{t("runner.programInput")}</span>
        <textarea aria-label={t("runner.programInput")} className="field min-h-24 font-mono" maxLength={8192} value={stdin} disabled={running} onChange={(event) => setStdin(event.target.value)} />
      </label>
      {error && <div role="alert" className="text-destructive">{error}{languages.length === 0 && <Button variant="outline" className="ml-3" onClick={() => setReload((value) => value + 1)}><RotateCcw />{t("runner.retry")}</Button>}</div>}
      <div className="flex items-center justify-between text-sm"><h2 className="font-semibold">{t("runner.output")}</h2><span role="status" className="text-muted-foreground">{running ? t("runner.running") : result?.status.description ?? t("runner.ready")}</span></div>
      <pre aria-label={t("runner.output")} className="box min-h-48 overflow-auto whitespace-pre-wrap break-words bg-muted p-5 font-mono text-sm">{running ? "…" : result ? executionOutput(result) : ""}</pre>
    </section>
  );
}