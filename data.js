/* =====================================================================
   ENGLISH CLUB WEBSITE – ALL CONTENT LIVES HERE
   To update the site, change this file only (and add pictures to /images).
   Dates are written YYYY-MM-DD. Leave a date as "" if it is not decided yet.
   Never put phone numbers or email addresses of students here.
   ===================================================================== */
window.SITE = {
  club: {
    name: "English Club",
    school: "Lumumba Secondary School",
    motto: "Speak · Read · Write · Create · Lead",
    slogan: "Lead to Serve",
    quote: "The hardest choices require the strongest wills.",
    year: "2026/2027",
    about: "The English Club of Lumumba Secondary School brings together students who love the English language. We meet twice a week to debate, perform, write and read, and we organise competitions and events for the whole school. Our aim is simple: to help every member speak with confidence, write with skill and lead with purpose.",
    // The online membership application (Google Form). Every "Apply to join" button opens it.
    joinFormUrl: "https://forms.gle/WdY5Z7pPwFCCREjc7",
  },

  // What we do (shown as cards)
  activities: [
    { icon: "mic", title: "Debate & Public Speaking", text: "Weekly debates, impromptu speeches and inter-school championships." },
    { icon: "mask", title: "Drama, Poetry & Storytelling", text: "Plays, poetry recitals and oral storytelling for school festivals." },
    { icon: "trophy", title: "Competitions", text: "Spelling bees, essay writing and English quizzes for every form." },
    { icon: "paper", title: "Club Newspaper", text: "Student news, stories, poems and opinions, published every semester." },
  ],

  // EVENTS – events with a future date (or no date yet) show as "Upcoming";
  // events whose date has passed show under "Past events" automatically.
  events: [
    { title: "Inter-class Debate Championship", date: "", time: "", venue: "School Hall",
      text: "Every class sends a team of three. Motions are announced one week before.", poster: "" },
    { title: "Spelling Bee – Heats", date: "", time: "", venue: "Library",
      text: "Junior and Senior levels. Winners go through to the school final.", poster: "" },
    { title: "Poetry & Drama Showcase", date: "", time: "", venue: "School Hall",
      text: "An afternoon of poems, short plays and speeches performed by club members.", poster: "" },
  ],

  // NEWS – newest first
  news: [
    { title: "Welcome to the English Club website", date: "2026-12-05", image: "",
      text: "This is the new home of the English Club online. Here you will find our upcoming events, photos from past events, every issue of our newspaper and how to join the club." },
  ],

  // GALLERY – one album per event. Put photos in images/gallery/<album-folder>/
  gallery: [
    // { album: "Inter-class Debate 2027", date: "2027-03-14", photos: [
    //     { src: "images/gallery/2027-03-debate/01.jpg", caption: "The winning team" } ] },
  ],

  // NEWSPAPER / MAGAZINE – put PDFs in /newspaper and covers in /newspaper
  newspaper: [
    // { title: "The Lumumba Voice", issue: "Issue 1", date: "2027-06-30", cover: "newspaper/issue-01-cover.jpg",
    //   pdf: "newspaper/issue-01.pdf", highlights: ["Debate champions", "Poetry corner", "Meet the leaders"] },
  ],

  // LEADERS – names and positions only (no contacts). Only leaders who agreed to be shown.
  // Optional: photo: "images/leaders/name.jpg", bio: "One sentence from the Leader Details form."
  leaders: [
    { name: "Mohammed H. Mohammed", position: "Sponsor", photo: "" },
    { name: "Sahal Yussuf Ali", position: "Chairperson", photo: "" },
  ],
};
