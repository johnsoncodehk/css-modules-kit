import type { CMKConfig } from '@css-modules-kit/core';
type TypeScript = typeof import('typescript');
import { createExportBuilder, type MatchesPattern, type Resolver } from '@css-modules-kit/core';
import type { Language } from '@volar/language-core';
import { CMK_DATA_KEY, isCSSModuleScript } from '../language-plugin.js';
import { getCodeFixesAtPosition } from './feature/code-fix.js';
import { getCompletionEntryDetails, getCompletionsAtPosition } from './feature/completion.js';
import { getDefinitionAndBoundSpan } from './feature/definition-and-bound-span.js';
import { getApplicableRefactors, getEditsForRefactor } from './feature/refactor.js';
import { getSemanticDiagnostics } from './feature/semantic-diagnostic.js';
import { getSyntacticDiagnostics } from './feature/syntactic-diagnostic.js';

export function proxyLanguageService(
  ts: TypeScript,
  language: Language<string>,
  languageService: import('typescript').LanguageService,
  project: import('typescript').server.Project,
  resolver: Resolver,
  matchesPattern: MatchesPattern,
  config: CMKConfig,
): import('typescript').LanguageService {
  const proxy: import('typescript').LanguageService = Object.create(null);

  for (const k of Object.keys(languageService) as (keyof import('typescript').LanguageService)[]) {
    const x = languageService[k]!;
    // @ts-expect-error - JS runtime trickery which is tricky to type tersely
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    proxy[k] = (...args: {}[]) => x.apply(languageService, args);
  }

  const getCSSModule = (path: string) => {
    const script = language.scripts.get(path);
    if (isCSSModuleScript(script)) {
      return script.generated.root[CMK_DATA_KEY];
    }
    return undefined;
  };
  const exportBuilder = createExportBuilder({ getCSSModule, resolver, matchesPattern });

  proxy.getSyntacticDiagnostics = getSyntacticDiagnostics(ts, language, languageService);
  proxy.getSemanticDiagnostics = getSemanticDiagnostics(
    ts,
    language,
    languageService,
    exportBuilder,
    resolver,
    matchesPattern,
    getCSSModule,
    config,
  );
  proxy.getApplicableRefactors = getApplicableRefactors(languageService, project);
  proxy.getEditsForRefactor = getEditsForRefactor(languageService);
  proxy.getCompletionsAtPosition = getCompletionsAtPosition(languageService, config);
  proxy.getCompletionEntryDetails = getCompletionEntryDetails(languageService, resolver, config);
  proxy.getCodeFixesAtPosition = getCodeFixesAtPosition(language, languageService, project, resolver, config);
  proxy.getDefinitionAndBoundSpan = getDefinitionAndBoundSpan(language, languageService);

  return proxy;
}
