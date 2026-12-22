/** Apps that open links in a browser of their own and say so in its name. */
const APPS = /Instagram|FBAN|FBAV|Messenger|TikTok|musical_ly/;

/** Whether a browser, by its name (User-Agent), is one inside another app. A wrong guess only shows or hides advice. */
export const inAppBrowser = (name: string | null) => APPS.test(name ?? "");
