# Third-Party Notices

Reviewed 2026-10-25. The exact installed versions are recorded in `package-lock.json`; upstream licence and copyright files in each package remain authoritative.

## Wardley reference and learning content

Catalog definitions and learning material are adapted and rewritten from **Wardley Maps** by Simon Wardley: <https://archive.learnwardleymapping.com/book.html>.

The source material is licensed under [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/). The adaptations in this project are shared under the same licence. Changes were made for concise in-product teaching, assessment prompts, examples, risk notes, and accessible presentation. Wardley Canvas is not affiliated with or endorsed by Simon Wardley.

OnlineWardleyMaps documentation (<https://docs.onlinewardleymaps.com/docs/dsl-reference/>) is used as an interoperability reference. This repository contains an independent parser and does not copy OnlineWardleyMaps implementation code.

## Fonts

| Font           | Copyright/source                                                                  | Licence                   |
| -------------- | --------------------------------------------------------------------------------- | ------------------------- |
| Inter          | Rasmus Andersson and Inter contributors — <https://github.com/rsms/inter>         | SIL Open Font License 1.1 |
| JetBrains Mono | The JetBrains Mono Project Authors — <https://github.com/JetBrains/JetBrainsMono> | SIL Open Font License 1.1 |

The fonts are bundled with the application through the `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono` packages; the app makes no requests to a font service.

## Direct runtime dependencies

| Packages                                                                           | Declared licence |
| ---------------------------------------------------------------------------------- | ---------------- |
| `@radix-ui/react-toast`, `@xyflow/react`, `react`, `react-dom`, `react-router-dom` | MIT              |
| `lucide-react`                                                                     | ISC              |
| `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`                | OFL-1.1          |

## Direct development dependencies

| Packages                                                                                                                                                                                                                                                                                                       | Declared licence |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `typescript`                                                                                                                                                                                                                                                                                                   | Apache-2.0       |
| `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/dom`, `@testing-library/jest-dom`, `@testing-library/react`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react-hooks`, `globals`, `prettier`, `@types/node`, `@types/react`, `@types/react-dom` | MIT              |

SPDX licence texts are available at <https://spdx.org/licenses/>. Redistribution must retain the copyright and licence notices supplied by each upstream package and font.
