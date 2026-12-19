import type { UserConfig, DefaultTheme } from "vitepress";

const shared: UserConfig = {
  title: "Typehold",
  cleanUrls: true,
  srcExclude: ["README.md"],
  themeConfig: {
    outline: "deep",
    search: {
      provider: "local",
    },
    socialLinks: [
      { icon: "github", link: "https://github.com/zkanda/typehold" },
    ],
  } satisfies DefaultTheme.Config,
};

export default shared;
