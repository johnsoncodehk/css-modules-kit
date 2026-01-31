type TypeScript = typeof import('typescript');
import { convertDiagnosticWithLocation } from '@css-modules-kit/core';
import type { Language } from '@volar/language-core';
import { CMK_DATA_KEY, isCSSModuleScript } from '../../language-plugin.js';

export function getSyntacticDiagnostics(
  ts: TypeScript,
  language: Language<string>,
  languageService: import('typescript').LanguageService,
): import('typescript').LanguageService['getSyntacticDiagnostics'] {
  return (...args) => {
    const [fileName] = args;
    const prior = languageService.getSyntacticDiagnostics(...args);
    const script = language.scripts.get(fileName);
    if (isCSSModuleScript(script)) {
      const virtualCode = script.generated.root;
      const diagnostics = virtualCode[CMK_DATA_KEY].diagnostics;
      const sourceFile = languageService.getProgram()!.getSourceFile(fileName)!;
      const tsDiagnostics = diagnostics.map((diagnostic) =>
        convertDiagnosticWithLocation(ts, diagnostic, () => sourceFile),
      );
      prior.push(...tsDiagnostics);
    }
    return prior;
  };
}
