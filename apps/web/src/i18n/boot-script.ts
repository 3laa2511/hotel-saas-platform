import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, THEME_STORAGE_KEY } from "./config";

/**
 * Runs in <head> before first paint. The server always renders Arabic/RTL in the light theme;
 * this applies the saved language direction and theme so returning visitors see no flash.
 * While a non-default language is pending, the body stays hidden until PreferencesProvider
 * has swapped the text (with a timeout so the page can never stay hidden).
 */
export const bootScript = `(function(){try{var d=document.documentElement;var l=localStorage.getItem(${JSON.stringify(
  LOCALE_STORAGE_KEY,
)});if(l==="en"||l==="ar"){d.lang=l;d.dir=l==="ar"?"rtl":"ltr";if(l!==${JSON.stringify(
  DEFAULT_LOCALE,
)}){d.setAttribute("data-locale-pending","");setTimeout(function(){d.removeAttribute("data-locale-pending")},3000)}}var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="dark"||(t===null&&window.matchMedia("(prefers-color-scheme: dark)").matches)){d.classList.add("dark")}}catch(e){}})();`;