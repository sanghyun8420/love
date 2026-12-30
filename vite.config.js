import { randomUUID } from 'node:crypto'

// Server-only changes should also give the deployed app a new revision.
export default {
  plugins: [
    {
      name: 'mongdol-release',
      apply: 'build',
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            attrs: { name: 'mongdol-release', content: randomUUID() },
            injectTo: 'head',
          },
        ]
      },
    },
  ],
}
