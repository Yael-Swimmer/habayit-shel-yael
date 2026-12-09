/*
 * הגדרות קטנות לאתר - אפשר להחליף ערך אחד ולשמור.
 *
 *   lavenderAnimated: true   -> זר הלבנדר בפוסטר מתנועע (הסרטון של יעל)
 *   lavenderAnimated: false  -> זר הלבנדר הקודם, הסטטי
 *
 *   plantIntro: true         -> (כרגע) העציץ והעלים מצטיירים והלבבות מתמלאים, ואז העלים נושמים
 *   plantIntro: false        -> בלי הפתיח - רק העלים זזים בעדינות
 *
 * לבדיקה בלי לשנות כלום אפשר להוסיף לכתובת האתר:  ?lavender=static  או  ?lavender=animated
 */
window.SITE_OPTIONS = {
  lavenderAnimated: false,
  plantIntro: true
};
