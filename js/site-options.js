/*
 * הגדרות קטנות לאתר - אפשר להחליף ערך אחד ולשמור.
 *
 *   lavenderAnimated: true   -> זר הלבנדר בפוסטר מתנועע (הסרטון של יעל)
 *   lavenderAnimated: false  -> זר הלבנדר הקודם, הסטטי
 *
 *   plantIntro: true         -> בפתיחת האתר העציץ והעלים "מצטיירים" (הסרטון של יעל) ואז העלים זזים
 *   plantIntro: false        -> בלי הפתיח - רק העלים זזים בעדינות (נשאר כך כרגע)
 *
 * לבדיקה בלי לשנות כלום אפשר להוסיף לכתובת האתר:  ?lavender=static  או  ?lavender=animated
 */
window.SITE_OPTIONS = {
  lavenderAnimated: false,
  plantIntro: false
};
