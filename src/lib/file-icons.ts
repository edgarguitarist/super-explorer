/**
 * Mapeo de extensión de archivo → nombre del SVG en /public/file-icons/.
 * Si la extensión no está aquí el componente FileIcon usa un fallback de Lucide.
 */
export const EXT_ICON_MAP: Record<string, string> = {
  // ── JavaScript / TypeScript ──────────────────────────────────────────────
  js: 'javascript', mjs: 'javascript', cjs: 'javascript',
  jsx: 'react',
  ts: 'typescript', mts: 'typescript', cts: 'typescript',
  tsx: 'react',

  // ── Web ──────────────────────────────────────────────────────────────────
  html: 'html', htm: 'html',
  css: 'css',
  scss: 'sass', sass: 'sass',
  less: 'less',

  // ── Datos / Config ───────────────────────────────────────────────────────
  json: 'json', jsonc: 'json',
  yaml: 'yaml', yml: 'yaml',
  toml: 'settings',
  xml: 'xml', plist: 'xml', rss: 'xml', atom: 'xml',
  ini: 'settings', cfg: 'settings', conf: 'settings', properties: 'settings',
  env: 'settings',
  editorconfig: 'editorconfig',
  tsconfig: 'tsconfig',

  // ── Markdown / texto ─────────────────────────────────────────────────────
  md: 'markdown', markdown: 'markdown', mdx: 'markdown',
  txt: 'readme',
  readme: 'readme',
  log: 'log',
  license: 'license',
  changelog: 'changelog',
  authors: 'authors',

  // ── Python ───────────────────────────────────────────────────────────────
  py: 'python', pyw: 'python', pyi: 'python',

  // ── Rust ─────────────────────────────────────────────────────────────────
  rs: 'rust',

  // ── Go ───────────────────────────────────────────────────────────────────
  go: 'go',

  // ── Java ecosystem ───────────────────────────────────────────────────────
  java: 'java',
  kt: 'kotlin', kts: 'kotlin',
  groovy: 'groovy', gvy: 'groovy',
  gradle: 'gradle',
  scala: 'scala', sc: 'scala',

  // ── C / C++ / C# ────────────────────────────────────────────────────────
  c: 'c',
  h: 'h', hh: 'h',
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', c_pp: 'cpp',
  hpp: 'cpp', hxx: 'cpp',
  cs: 'csharp',

  // ── Otros lenguajes ──────────────────────────────────────────────────────
  swift: 'swift',
  php: 'php',
  rb: 'ruby', rake: 'ruby', gemspec: 'ruby',
  lua: 'lua',
  r: 'r',
  dart: 'dart',
  hs: 'haskell', lhs: 'haskell',
  ml: 'ocaml', mli: 'ocaml',
  fs: 'fsharp', fsx: 'fsharp', fsi: 'fsharp',
  ex: 'elixir', exs: 'elixir',
  erl: 'erlang', hrl: 'erlang',
  clj: 'clojure', cljs: 'clojure', cljc: 'clojure', edn: 'clojure',
  lisp: 'lisp', el: 'lisp',
  scm: 'scheme',
  rkt: 'racket',
  pl: 'perl', pm: 'perl',
  cr: 'crystal',
  nim: 'nim', nims: 'nim',
  zig: 'zig',
  sol: 'solidity',
  cob: 'cobol', cobol: 'cobol', cbl: 'cobol',
  f: 'fortran', f90: 'fortran', f95: 'fortran', for: 'fortran',
  asm: 'assembly', s: 'assembly', nasm: 'assembly',
  vimrc: 'vim', vim: 'vim',
  groovyf: 'groovy',
  prisma: 'prisma',
  tf: 'terraform', tfvars: 'terraform',
  astro: 'astro',
  graphql: 'graphql', gql: 'graphql',

  // ── Frameworks frontend ───────────────────────────────────────────────────
  vue: 'vue',
  svelte: 'svelte',

  // ── Shell / Scripts ───────────────────────────────────────────────────────
  sh: 'console', bash: 'console', zsh: 'console', fish: 'console', nu: 'console',
  ps1: 'powershell', psm1: 'powershell', psd1: 'powershell',
  bat: 'exe', cmd: 'exe',

  // ── Base de datos ─────────────────────────────────────────────────────────
  sql: 'database', sqlite: 'database', db: 'database',

  // ── Build / tooling ───────────────────────────────────────────────────────
  makefile: 'makefile', mk: 'makefile',
  cmake: 'cmake', cmakelists: 'cmake',
  dockerfile: 'docker',
  nginx: 'nginx',
  babel: 'babel',
  webpack: 'webpack',
  rollup: 'rollup',
  vite: 'vite',
  jest: 'jest',
  eslint: 'eslint', eslintrc: 'eslint',
  prettier: 'prettier', prettierrc: 'prettier',
  lock: 'lock',
  gitignore: 'git', gitattributes: 'git', gitmodules: 'git',

  // ── Medios ────────────────────────────────────────────────────────────────
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image',
  webp: 'image', bmp: 'image', ico: 'image', avif: 'image',
  svg: 'image', tiff: 'image', tif: 'image',
  mp3: 'audio', wav: 'audio', flac: 'audio', aac: 'audio',
  ogg: 'audio', m4a: 'audio', opus: 'audio',
  mp4: 'video', webm: 'video', mov: 'video', avi: 'video',
  mkv: 'video', wmv: 'video', flv: 'video', m4v: 'video',

  // ── Archivos comprimidos ──────────────────────────────────────────────────
  zip: 'zip', rar: 'zip', gz: 'zip', bz2: 'zip',
  xz: 'zip', tar: 'zip', '7z': 'zip', zst: 'zip',

  // ── Documentos ───────────────────────────────────────────────────────────
  pdf: 'pdf',

  // ── Certificados ─────────────────────────────────────────────────────────
  pem: 'certificate', cer: 'certificate', crt: 'certificate',
  p12: 'certificate', pfx: 'certificate', key: 'certificate',

  // ── Binarios ─────────────────────────────────────────────────────────────
  exe: 'exe', dll: 'exe', so: 'exe', dylib: 'exe',
}

/** Nombre base del SVG para una extensión dada, o null si no hay mapeo. */
export function getIconName(ext: string): string | null {
  return EXT_ICON_MAP[ext.toLowerCase()] ?? null
}

/** URL pública del SVG, lista para usar en <img src>. */
export function getIconUrl(ext: string): string | null {
  const name = getIconName(ext)
  return name ? `/file-icons/${name}.svg` : null
}
