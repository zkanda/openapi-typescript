import { defineConfig } from "vitepress";
import sharedConfig from "./shared";

export default defineConfig({
  description: "Consume OpenAPI 3.0 & 3.1 schemas in TypeScript",
  themeConfig: {
    nav: [
      {
        text: "Version",
        items: [
          { text: "9.x", link: "/introduction" },
          { text: "6.x", link: "/6.x/introduction" },
        ],
      },
    ],
    sidebar: {
      // 6.x docs
      "/6.x/": [
        {
          text: "openapi-typescript (6.x)",
          items: [
            { text: "Introduction", link: "/6.x/introduction" },
            { text: "CLI", link: "/6.x/cli" },
            { text: "Node.js API", link: "/6.x/node" },
            { text: "Advanced", link: "/6.x/advanced" },
            { text: "About", link: "/6.x/about" },
          ],
        },
        {
          text: "typehold-fetch",
          items: [
            { text: "Getting Started", link: "/typehold-fetch/" },
            {
              text: "Middleware & Auth",
              link: "/typehold-fetch/middleware-auth",
            },
            { text: "Testing", link: "/typehold-fetch/testing" },
            { text: "Examples", link: "/typehold-fetch/examples" },
            { text: "API", link: "/typehold-fetch/api" },
          ],
        },
      ],
      // default docs
      "/": [
        {
          text: "typehold",
          items: [
            { text: "Introduction", link: "/introduction" },
            { text: "CLI", link: "/cli" },
            { text: "Node.js API", link: "/node" },
            { text: "Examples", link: "/examples" },
            { text: "Migration Guide", link: "/migration-guide" },
            { text: "Advanced", link: "/advanced" },
          ],
        },
        {
          text: "typehold-fetch",
          items: [
            { text: "Getting Started", link: "/typehold-fetch/" },
            {
              text: "Middleware & Auth",
              link: "/typehold-fetch/middleware-auth",
            },
            { text: "Testing", link: "/typehold-fetch/testing" },
            { text: "Examples", link: "/typehold-fetch/examples" },
            { text: "API", link: "/typehold-fetch/api" },
          ],
        },
        { text: "About", link: "/about" },
      ],
    },
    socialLinks: [
      {
        icon: "github",
        link: "https://github.com/zkanda/typehold",
      },
    ],
    footer: {
      message:
        'Released under the <a href="https://github.com/zkanda/typehold/blob/main/LICENSE">MIT License</a>.',
    },
  },
});
