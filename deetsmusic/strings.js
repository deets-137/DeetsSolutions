/* DeetsMusic page — UI copy (docs/support.md, "The page").

   EVERY user-facing string on the DeetsMusic page lives in this one flat
   object; deetsmusic.js holds no copy of its own. Aditya leads this page's
   design and writes its words. Claude may ADD a string when wiring up new
   UI, but every Claude-authored value must be prefixed "[ph]" — a
   placeholder Aditya rewrites, deleting the prefix as he goes. Claude never
   edits an un-prefixed (handwritten) value, and nothing still carrying
   "[ph]" may ship.

   State of his pass: DONE. Every string, the boards' Filter and Sort
   included, was approved in chat 2026-09-14; the board-thread strings (thread
   page, comments, moderation) on 2026-09-15; and the POLL block on 2026-09-15
   — section comments below name the lines he dictated; the release-notes
   layout strings on 2026-09-16. The product pass-1 block was approved
   2026-10-06 in full; anything added from here carries [ph], except the
   admin pages' strings (deetsmusic/admin/): those need no [ph] (his call,
   2026-11-01; CLAUDE.md › Copy).

   {curly} tokens are filled by deetsmusic.js — keep a token if you keep
   the fact it carries; drop it freely otherwise. */
window.DM_STRINGS = {
  /* page bar + meta */
  /* page bar buttons: dictated by Aditya in chat, 2026-09-14 */
  ctaDownload: "Download: V {v}",
  ctaSuggest:  "Suggestions",
  ctaReport:   "Bug!",
  mockBadge:   "Mock data",
  noticeLabel: "Notice",

  /* install */
  /* install box: approved by Aditya in chat, 2026-09-14 (all un-[ph] lines
     here; name and version format are his edits) */
  installName:    "DeetsMusic",
  installLoading: "Looking for the latest version…",
  installVersion: "V{v} · {date}",
  installSize:    "{mb} MB installer",
  installButton:  "Download Directly", /* his words, 2026-12-02 (was "Download for Windows") */
  installNone:    "No installer is up right now. Check back soon.",
  installFailed:  "Couldn't reach the download server.",
  installNeeds:   "Apple Music subscription required.",
  /* the install row: Windows mark, colon, Download Directly + Windows Store (his words and
     layout, 2026-12-02; DeetsMusic docs/ops/STORE.md §7) */
  storeButton:    "Windows Store",
  /* browser warning steps: approved by Aditya in chat, 2026-09-15 (replaces the
     "not code-signed yet" line). The page shows the visitor's own browser, and
     "Other browsers" shows the rest. Edge and Firefox were tested on his PC with
     0.6.0; Chrome was not. */
  installSigned:        "Installer's signed by Aditya Sundaram but not commonly downloaded, so there will be a browser warning for now rip. ",
  /* the ⓘ note beside installSigned: label and text approved by Aditya in chat, 2026-09-15 */
  installWhyLabel:      "Why the warning?",
  installWhy:           "Why the warning? Browsers trust a file more as more people download it safely. Each new version of DeetsMusic starts with no download history, so the warning shows less often as more people download that version.",
  installSteps_edge:    "Edge: in the download list, click … › Keep, then the arrow on Delete › Keep anyway.",
  installSteps_firefox: "Firefox: in the downloads panel, click the arrow next to the file and allow the download. When you open it, Windows may show a blue screen: click More info, then Run anyway.",
  installSteps_chrome:  "Chrome: in the download list, click Keep. When you open it, Windows may show a blue screen: click More info, then Run anyway.",
  installOtherBrowsers: "Other browsers",

  /* product pass 1 (docs/archive/deetsmusic-page-pass.md §3), added 2026-10-06.
     Every claim is checked against the app's shipped docs (the doc in
     brackets on each feature). Approved by Aditya in chat 2026-10-06, alt
     texts included. */
  /* the line under the page bar: approved by Aditya in chat, 2026-10-06 */
  tagline:          "Free. Lightweight. Uniquely Deets. An Apple Music player for Windows.",

  /* features: the everyday grid, then the "Only in DeetsMusic" row (his call).
     The looks tile is 6 × 4: the app's menu offers four skins, not Vanilla. */
  featuresTitle:    "Features",
  feat_lastfm_t:    "Last.fm Scrobbling",                 /* integrations/LASTFM.md */
  feat_lastfm_b:    "[Had to be the first one listed yk] Live logging your listening history to Last.Fm so you can make your own rewinds and get better recs.",
  feat_discord_t:   "Discord Status + Webhooks",         /* integrations/FRIENDS.md */
  feat_discord_b:   "Optionally have what you're listening to live update as a Discord status. Can also add a Disc channel to post Song of the Days to.",
  feat_airplay_t:   "Airplay",                  /* integrations/AIRPLAY.md */
  feat_airplay_b:   "Link up w any airplay speaker and stream just DeetsMusic audio or your entire PC audio (figured it'd be cool but not by default).",
  feat_sizes_t:     "Mini, Midi and Max",                 /* architecture/SURFACES-AND-CARDS.md */
  feat_sizes_b:     "Different UI layouts for different sized app size. Mini and midi don't take a lot of space and hold a panel or two if that's all you need.",
  feat_looks_t:     "6 themes × 4 skins",                 /* architecture/UI-ARCHITECTURE.md */
  feat_looks_b:     "24 looks matching the website (for now lol). Themes are color schemes on top of the skins' skeleton (unique animations, style, etc). ",
  feat_eq_t:        "Equalizer",                          /* features/SOUND.md */
  feat_eq_b:        "Tune the bass, treble, and more with a 10 band EQ. Set your own presets (please and let me know any changes you want there lol).",
  onlyTitle:        "Only in DeetsMusic",
  feat_rooms_t:     "Listening rooms",                    /* integrations/ROOMS.md */
  feat_rooms_b:     "Add friends in app & start a room where you and your friends can listen to music, queue up songs, and vibe together.",
  feat_agent_t:     "MCP & CLI Interfaces [For Nerds]", /* integrations/AGENT.md */
  feat_agent_b:     "An MCP and CLI allow your preferred AI system to make a playlist, queue up songs, and operate the app for you. Disabled by default.",

  /* screenshots: the demo's mock songs, in the visitor's own theme × skin.
     Title, hint, click line and the Max caption approved/dictated by
     Aditya in chat, 2026-10-06, and its alt text too. The full player's
     caption is his (2026-10-11), and its alt text approved the same day. */
  shotsTitle:       "Demos",
  shotsHint:        "Matches the selected skin and theme of the website",
  shotsClick:       "Click a picture to try the full demo.",
  shot_max:         "Max",
  shot_maxAlt:      "DeetsMusic at Max size, with several cards open at once.",
  shot_full:        "Full Screen Player",
  shot_fullAlt:     "DeetsMusic's full screen player: a large album cover between the Queue and History.",

  /* requirements + trust: its own box after the pictures, no VirusTotal (his call) */
  trustTitle:       "Requirements AND More",   /* approved by Aditya in chat, 2026-10-06 */
  trust_systemK:    "System",
  trust_system:     "Windows 11 (x64) [untested on W10 but it'd probably mostly work? Let me know, happy to fix it up]",
  trust_installK:   "Install",
  trust_install:    "Download button above downloads an installer which should set everything up easy peasy for ya.",
  trust_updatesK:   "Updates",
  trust_updates:    "In app, you should get a notification that an update is available or (Settings > Updates > Check now)",
  trust_signedK:    "Signed",
  trust_signed:     "Code-signed by Aditya Sundaram.",
  trust_airplayK:   "AirPlay",
  trust_airplay:    "Should work with any Airplay 2 receiver (tested and confirmed on HomePods)",
  trust_sourceK:    "Source",
  trust_source:     "Free and open source under the MIT license. You can mod and mess w it as you like. ",
  trust_repo:       "Read the code on GitHub",
  trust_license:    "License",
  trust_support:    "Bugs and ideas on this page, not GitHub. GitHub issues feels too formal lol.",

  /* status */
  /* status box: the lines without [ph] were approved by Aditya in chat, 2026-09-14 */
  statusTitle:        "Status",
  /* dictated by Aditya in chat, 2026-09-14 — what the status reading is about;
     renamed by him 2026-09-15: the check probes music-api /health (the token mint) */
  statusSubject:      "DeetsMusic Gatekeeper:",
  /* the second row, approved by Aditya in chat, 2026-09-15 — probes /update/deetsmusic/health */
  statusSubject_installer: "DeetsMusic installer:",
  /* the third row, approved by Aditya in chat, 2026-09-17 — probes
     rooms.deets.solutions/health (rooms-status.md §2c) */
  statusSubject_rooms: "DeetsMusic rooms:",
  status_up:          "Up",
  status_degraded:    "Degraded",
  status_down:        "Down",
  status_unknown:     "Checking",
  status_unmonitored: "Not monitored",
  statusEmpty:        "No checks have run yet.",
  statusUnmonitored:  "Nothing is checking this yet.",
  statusFailed:       "Couldn't load the status.",
  statusCellOk:       "{time} · OK · {ms} ms",
  statusCellBad:      "{time} · Failed · {note}",
  stripOld:           "6 hours ago",
  stripNow:           "Now",

  /* release notes */
  /* release notes: title, hint, the Latest / Notes only tags and the three
     withdrawn lines approved or dictated by Aditya in chat, 2026-09-14 */
  releasesTitle:      "Release notes",
  releasesHint:       "Click the card for update notes",
  releasesLoading:    "Loading release notes…",
  releasesFailed:     "Release notes aren't available right now.",
  releasesEmpty:      "No releases yet.",
  tagLatest:          "Latest",
  tagWithdrawn:       "Withdrawn",
  tagNotesOnly:       "Notes only",
  relDownload:        "Download {v} ({mb} MB)",
  relWithdrawnReason: "Withdrawn: {reason}",
  relWithdrawn:       "This version was withdrawn, so it has no download.",
  relHistory:         "This version came out before the updater, so it has no download here.",
  relNoNotes:         "No notes for this version.",
  /* release notes layout: approved by Aditya in chat, 2026-09-16 */
  relEarlier:         "Earlier releases",
  relMore:            "+{n} more",   /* a version card past its first three changes */

  /* boards */
  /* Suggestions + Known issues boards, top to bottom — every string from
     here through the errors approved by Aditya in chat, 2026-09-14 */
  suggestTitle: "Suggestions",
  suggestOpen:  "Suggest something",   /* the + button's label and hover tip */
  suggestEmpty: "No suggestions yet.",
  issuesTitle:  "Known issues",
  issuesOpen:   "Report a bug",       /* the + button's label and hover tip */
  issuesEmpty:  "No known issues.",
  boardLoading: "Loading…",
  boardFailed:  "Couldn't load this list.",
  postMore:     "More",
  postLess:     "Less",
  interestLabel: "Show interest",
  interestDone:  "You showed interest",
  interestAria:  "Show interest in this suggestion, {n} so far",
  /* the same ▲ button on a known issue */
  interestLabel_issue: "This affects me too",
  interestDone_issue:  "You said this affects you",
  interestAria_issue:  "Say this affects you too, {n} so far",

  state_new:     "New",
  state_open:    "Open",
  state_planned: "Planned",
  state_fixed:   "Fixed",
  state_wontfix: "Won't fix",
  state_closed:  "Closed",

  /* board toolbars — Filter + Sort: approved by Aditya in chat, 2026-09-14 */
  filterPill:     "Filter",
  filterStatus:   "Status",
  filterVersion:  "Version",
  filterClear:    "Clear filters",
  filterNone:     "None",   /* the Filter pill's value when nothing is ticked — dictated by Aditya in chat, 2026-09-14 */
  versionUnknown: "Not given",   /* a bug sent without a version */
  sortPill:       "Sort",
  sortVotes:      "Votes",
  sortDate:       "Date",
  sortAsc:        "Ascending",
  sortDesc:       "Descending",
  boardNoMatch:   "Nothing matches these filters.",

  /* the post form (both boards) */
  formTitleLabel:     "Title",
  /* both title placeholders dictated by Aditya in chat, 2026-09-14 (the page caps titles at 10 words) */
  formTitleIssuePh:   "Bug in 10 words",
  formTitleSuggestPh: "Request in 10 words",
  formBodyLabel:      "Details",
  /* the closing "Be as descriptive as possible!" in both body placeholders was dictated by Aditya in chat, 2026-09-14 */
  formBodyIssuePh:    "What you did, what you expected, and what happened instead. Be as descriptive as possible!",
  formBodySuggestPh:  "What it would do, and when you would use it. Be as descriptive as possible!",
  formVersionLabel:   "DeetsMusic version (Settings › About)",
  versionAll:         "All",   /* the version picker's catch-all choice */
  formCount:          "{n} / {max}",
  formSend:           "Send",
  formSending:        "Sending…",
  formCancel:         "Cancel",
  sentToast:          "Sent. This page is your private link to it.",

  /* errors (keys are the worker's error codes) */
  err_rate:              "Too many posts at once. Wait a minute and try again.",
  err_slow_down:         "Too many requests at once. Wait a minute and try again.",
  err_too_large:         "That is too long to send.",
  err_credential_shaped: "That looks like it contains a sign-in token. Remove it and try again.",
  err_title:             "Add a title (up to 120 characters).",
  err_title_words:       "Keep the title to 10 words.",
  err_body:              "Add some details (up to 4000 characters).",
  err_ticket:            "That post isn't available.",
  err_off:               "This is switched off for now.",
  err_network:           "Couldn't reach the server. Try again soon.",
  err_generic:           "Something went wrong. Try again soon.",
  err_owner:             "Only the owner can do that. Sign in again and reload.",

  /* owner menu — right-click a post, signed in as Aditya. Approved by Aditya in chat, 2026-09-14 */
  menuAria:          "Actions for {title}",
  menuStatus:        "Status",
  menuHide:          "Hide",
  menuShow:          "Show",
  menuReply:         "Reply",
  // Editing his own replies (support.md, "Editing posts" › His replies), 2026-10-30.
  menuEdit:          "Edit",
  editSave:          "Save",
  editCancel:        "Cancel",
  replyEdited:       "edited",
  editTitleAria:     "Title",
  editBodyAria:      "Details",
  ticketEditedBy:    "Edited by Aditya {date}",
  menuDelete:        "Delete",
  menuDeleteConfirm: "Click again to delete",
  tagHidden:         "Hidden",

  /* a ticket (#t=<code>) */
  /* ticket page lines without [ph]: approved by Aditya in chat, 2026-09-14.
     ticketSent is his wording; ticketVersion is his install-box "V{v}" format. */
  ticketBack:            "← Back to DeetsMusic",
  ticketLoading:         "Loading your post…",
  ticketMissing:         "No post matches this link.",
  ticketFailed:          "Couldn't load this post.",
  /* the two kind tags (also on "Your posts"): approved by Aditya in chat, 2026-09-14 */
  ticketKind_issue:      "Bug",
  ticketKind_suggestion: "Suggestion",
  ticketPrivate:         "Private",
  ticketPublic:          "On the board",
  ticketSent:            "Submitted {date}",
  ticketUpdated:         "Updated {date}",
  // A deleted post, read by its link from the archive (support.md, "The archive"), 2026-10-30.
  // His call, same day: "Removed" read as clinical, so the poster sees "Closed".
  ticketRemoved:         "Closed",
  ticketRemovedOn:       "Closed {date}",
  ticketRemovedLead:     "This post is closed and no longer on the boards. You can still read it and its replies here.",
  ticketVersion:         "V{v}",
  ticketVersionAll:      "All versions",
  ticketKeep:            "This link is the only way back to this post.",
  ticketCopy:            "Copy link",
  ticketCopied:          "Link copied.",
  repliesTitle:          "Replies",
  repliesEmpty:          "No replies yet.",
  authorOwner:           "Aditya",
  authorReporter:        "You",
  replyLabel:            "Add a reply",
  replySend:             "Reply",
  replySent:             "Reply sent.",

  /* a public thread (#p=<pid>) — the same page read-only, reached by
     clicking a card on either board. Approved by Aditya in chat, 2026-09-15.
     The thread reuses his ticketMissing, ticketFailed and tagHidden rather
     than saying the same thing twice. */
  threadOpen:            "Open this post",
  threadLoading:         "Loading this post…",   /* ticketLoading says "your" — this one isn't */
  threadShare:           "Anyone with this link can read this post.",
  authorPoster:          "Poster",   /* the byline where #t= says "You" — here it isn't you */

  /* signed-in comments on a public thread. Approved by Aditya in chat,
     2026-09-15; commentSignin is BOTH the resting prompt and the worker's
     401, his call — it is one sentence, so it is one string. */
  commentLabel:          "Add a comment",
  commentSend:           "Comment",
  commentSent:           "Comment sent.",
  commentSignin:         "Sign in to leave a comment.",
  commentSigninGo:       "Sign in",
  err_blocked:           "You can't comment on the boards.",
  err_name:              "Add a name to your profile first.",

  /* owner moderation of a thread row. Approved by Aditya in chat, 2026-09-15.
     menuHide / menuShow / menuDelete / menuDeleteConfirm and tagHidden are
     reused from the post menu. */
  replyMenuAria:         "Actions for {who}'s comment",
  menuBlock:             "Block",
  menuBlockConfirm:      "Click again to block",
  menuUnblock:           "Unblock",
  commentBlocked:        "Blocked",
  err_reply:             "That comment isn't available.",

  /* POLLS (2026-09-15, docs/support.md "Polls"). Approved by Aditya in chat,
     2026-09-15, after a pass that measured every draft against his own lines:
     bare labels take no
     full stop and sentences do ("No suggestions yet."), a failure says what
     happened and what to do ("Keep the title to 10 words."), negatives
     contract and pronouns do not ("isn't", but "That is too long to send"),
     and a person who posted is the "Poster". Four drafts said something he
     had already said and were collapsed into one key, as his threads pass
     did with commentSignin. */
  pollAdd:            "Add a poll",
  pollDrop:           "Remove poll",
  pollOptionPh:       "Option {n}",
  pollAddOption:      "Add an option",   /* the composer's row button AND the reader's */
  pollEditRemove:     "Remove option {n}",
  pollModeLabel:      "Picks",
  pollModeOne:        "One",
  pollModeMany:       "Several",

  /* reading a poll. The counts show from the first look — the animation is
     the vote landing, not a reveal (his call, 2026-09-15). Hints take no full
     stop, the way releasesHint and mineLead do not. */
  pollAria:           "Poll: {question}",
  pollVotes:          "{n} votes",
  pollVotesOne:       "1 vote",
  pollShare:          "{n}%",
  pollMine:           "You picked this",
  pollPickOne:        "Pick one",
  pollPickMany:       "Pick as many as you want",
  pollSignin:         "Sign in to vote.",
  pollOptionPlace:    "Another option",
  pollOptionSend:     "Add",
  /* picking is local; this sends the ballot. Off until there is something
     unsent, so a poll costs one write per mind made up. */
  pollVote:           "Vote",

  /* closed. Closed by its author and closed because the post is are different
     facts, so they are different lines — and only the first can be reopened.
     pollClosed is BOTH the line on the poll and the worker's poll_closed
     refusal, because it is one sentence either way. */
  pollClosed:         "This poll is closed.",
  pollClosedState:    "This poll closed with the post.",
  pollClose:          "Close poll",
  pollReopen:         "Reopen poll",
  pollClosedToast:    "Poll closed.",
  pollReopenedToast:  "Poll reopened.",
  /* the board card's mark: a thread HAS a poll, never how the vote is going */
  tagPoll:            "Poll",
  /* the owner's per-option menu — the price of letting anyone add one.
     menuHide / menuShow are reused from the post menu. */
  pollOptionMenu:     "Actions for this option",
  /* the worker's poll errors (poll_closed reuses pollClosed above) */
  err_poll_options:   "Give the poll 2 to 6 options.",
  err_poll_duplicate: "That option is already on the poll.",
  err_poll_full:      "This poll is full at 6 options.",
  err_poll_fixed:     "Only the poster can add options to this poll.",
  err_one_choice:     "This poll takes one pick.",
  err_options:        "That pick isn't on this poll.",
  err_option_text:    "Add an option first.",
  err_poll:           "That poll isn't available.",
  err_author:         "Only the poster can do that.",

  /* your posts (this browser's list of codes) — the whole box approved by
     Aditya in chat, 2026-09-14; mineLead and mineClose are his dictation */
  mineTitle:  "Your posts",
  mineLead:   "Links saved locally in this browser only",
  mineNewReply: "New reply",   /* 2026-10-26: Aditya replied since this browser last opened the thread */
  mineClose:  "Close",
  mineCloseConfirm: "Click again to close",
  mineCloseAria:    "Close {title}",
  closedToast:      "Closed.",

  /* admin page + usage box — owner only (DeetsMusic USAGE-COUNTS.md §6), added
     2026-10-14 and approved by Aditya in chat the same day ("remove the ph"). Metric names (log.error.lastfm, apple.library.429)
     and setting keys are shown as the worker stores them: data, not copy. */
  /* The Inbox (support.md, "The admin page" › The Inbox), added 2026-10-26; awaiting his OK. */
  inboxTitle:            "Inbox",
  inboxShowPill:         "Show",
  inboxShow_waiting:     "Waiting on you",
  inboxShow_open:        "Not closed",
  inboxShow_all:         "Everything",
  inboxKindPill:         "Kind",
  inboxKind_all:         "Both",
  inboxKind_suggestion:  "Suggestions",
  inboxKind_issue:       "Bugs",
  inboxLoading:          "Reading the posts…",
  inboxFailed:           "Couldn't read the posts.",
  inboxReading:          "Reading {n} threads…",
  inboxWaitingOne:       "1 post is waiting on you.",
  inboxWaitingMany:      "{n} posts are waiting on you.",
  inboxEmptyWaiting:     "Nothing is waiting on you.",
  inboxEmpty:            "No posts match.",
  inboxWaiting:          "Waiting on you",
  inboxInterest:         "▲ {n}",
  inboxFrom_app:         "From the app",
  inboxFrom_web:         "From the website",
  inboxLogOne:           "App log (1 line)",
  inboxLogMany:          "App log ({n} lines)",
  inboxStatusPill:       "Status",
  inboxReplyLabel:       "Reply as Aditya",
  inboxReplyAria:        "Reply to {title}",
  // Read marks (support.md, "Read marks"): did his reply reach the filer.
  inboxSeen_app:         "Seen in the app {date}",
  inboxSeen_web:         "Seen on the website {date}",
  inboxOpened:           "Opened {date}",
  inboxNotSeen:          "Not seen yet",
  inboxReadAt:           "Last checked {date}",

  adminLink:         "Admin",
  adminTitle:        "DeetsMusic admin",
  adminChecking:     "Checking who you are…",
  adminSignedOut:    "Sign in as the owner to see this page.",
  adminNotOwner:     "This page is for the owner only.",
  usageTitle:        "Usage",
  usageChannelPill:  "Channel",
  usageCh_live:      "Live",
  usageCh_beta:      "Beta",
  usageCh_dev:       "Dev",
  usageCh_owner:     "Owner",
  usageWeekPill:     "Week",
  usageLoading:      "Reading the counts…",
  usageFailed:       "Couldn't read the usage counts.",
  usageToday:        "Today so far",
  usageThisWeek:     "This week",
  usageThisMonth:    "This month",
  usageReports:      "Settings reports",
  usageDaily:        "Active installs per day",
  usageDailyAxis:    "{from} to {to} · peak {max}",
  usageNone:         "No counts yet.",
  /* Minutes listened (DeetsMusic USAGE-COUNTS.md §17), the Stats tab — drafts, for Aditya to edit */
  dashTab_stats:     "Stats",
  usageListen:       "Minutes listened",
  usageListenLead:   "Each install sends a day's minutes the next time it opens, so the newest days are still filling in. The tiles read the 7 days that end on the newest day received.",
  usageListenSpan:   "{from} to {to}",
  tileListenSum:     "Total minutes",
  tileListenMean:    "Average",
  tileListenMedian:  "Median",
  tileListenPer:     "Minutes per install a day",
  tileListenZero:    "At 0 min",
  tileListenZeroSub: "{n} of {of} install-days",
  /* Library size (DeetsMusic USAGE-COUNTS.md §19), the Stats tab — admin page, no [ph] */
  usageLibrary:        "Library size",
  usageLibraryLead:    "Songs in each install's Apple library, rounded up to 100. The tiles read the newest week of health reports, which fills in during the week after it; until the first one arrives, they read the first starts on the newest version. The table reads the first start on each version, so a release shows here the day it goes out. One install is in both, so the two are never added together.",
  usageLibraryWeek:    "Week of {week}",
  usageLibraryOver:    "Over {n}",
  usageLibraryVersion: "Version",
  usageLibraryMoved:   "Installs that started each version",
  usageLibraryFirst:   "First starts on v{v}; no health week yet",
  tileLibraryInstalls: "Installs",
  tileLibraryMedian:   "Median",
  tileLibraryP90:      "90th percentile",
  tileLibraryP90Sub:   "Songs; 1 in 10 has more",
  tileLibraryMax:      "Largest",
  tileLibrarySongs:    "Songs",
  /* "As received" on the Stats tab: every stream the worker sends, one shape for each (his call,
     2026-11-03) — admin page, no [ph]; drafts, for Aditya to edit */
  rawListen:        "Minutes, as received",
  rawLibraryWeek:   "Library sizes from the health reports, as received",
  rawLibraryMoved:  "Library sizes from first starts, as received",
  rawSync:          "Sync times, as received",
  rawAllTitle:      "Everything else the worker sends",
  rawAllLead:       "Each stream as it arrives, nothing held back. A lighter column is a day or week still filling in.",
  rawActive:        "Day, week and month counts",
  rawEvents:        "Updates, downloads and first starts",
  rawUses:          "Feature use",
  rawReach:         "Feature reach",
  rawAgents:        "AI app and terminal routes",
  rawWeeks:         "Settings reports per week",
  rawShares:        "Settings shares, {week}",
  rawHealth:        "Health metrics, {week}",
  rawChosenWeek:    "The week the Week pill picks.",
  rawWhatMinutes:   "Each column is that day's minutes, by version.",
  rawWhatInstalls:  "Each column is the installs counted, by version.",
  rawWhatReports:   "Each column is the installs that reported, by version.",
  rawWhatByName:    "Each column is the counts, by name.",
  rawWhatWeekly:    "Each column is the settings reports that week.",
  rawMeta:          "{n} lines, {from} to {to}",
  rawMetaLines:     "{n} lines",
  rawNone:          "Nothing received yet.",
  rawRows:          "Every line ({n})",
  rawFilling:       "still filling",
  rawDay:           "Day",
  rawWeek:          "Week",
  rawPeriod:        "Period",
  rawVersion:       "Version",
  rawMinutes:       "Minutes",
  rawInstalls:      "Installs",
  rawSongs:         "Songs",
  rawMetric:        "Metric",
  rawBucket:        "Bucket",
  rawCount:         "Count",
  rawName:          "Name",
  rawRoute:         "Route",
  rawReports:       "Reports",
  rawSetting:       "Setting",
  rawValue:         "Value",
  /* Library sync speed (DeetsMusic USAGE-COUNTS.md §20), the Stats tab — admin page, no [ph] */
  usageSync:           "Library sync",
  usageSyncLead:       "How long a library sync takes until the songs are on screen, from the newest week of health reports. Each tile is the median of the installs' own averages. A quick sync reads only the newest songs; when it cannot account for Apple's count, a full sync follows, and that pair counts as fell back.",
  usageSyncSec:        "{s} s",
  tileSyncFull:        "Full sync",
  tileSyncQuick:       "Quick sync",
  tileSyncPer1k:       "Full sync per 1,000 songs",
  tileSyncPer1kSub:    "Median",
  tileSyncInstalls:    "Median of {n} installs",
  tileSyncFell:        "Fell back to full",
  tileSyncFellSub:     "Installs; {n} ran a quick sync",
  /* Feature use (DeetsMusic USAGE-COUNTS.md §18) — admin page, no [ph] (his call, 2026-11-01) */
  usageUses:         "Feature use, the last 7 days",
  usageUsesLead:     "Each install sends a day's counts with that day's minutes. Installs: how many used it at least once. Share: of the installs that sent that day's counts.",
  usageUsesName:     "Use",
  usageUsesInstalls: "Installs",
  usageUsesTotal:    "Times",
  usageUsesShare:    "Share",
  usageUsesReports:  "{n} installs sent their counts",
  "use.later.save.menu":    "Listen Later, from a right-click",
  "use.later.save.compass": "Listen Later, from the Compass",
  "use.later.save.agent":   "Listen Later, from an AI app",
  "use.later.auto":         "Songs taken out after a full play",
  "use.later.skip":         "Songs taken out on a skip",
  "use.later.undo":         "Undo on a Listen Later toast",
  /* Feature reach (DeetsMusic USAGE-COUNTS.md §21) — admin page, no [ph]. Every "use." key here is
     a row of Feature reach, 0 or not, so a new name in the app's USE_COUNTS gets a line here too. */
  "use.panel.sleep":        "Sleep timer panel opened",
  "use.panel.sound":        "Sound panel opened",
  "use.panel.playon":       "Play on panel opened",
  "use.panel.room":         "Room panel opened",
  "use.panel.pin":          "Pin panel opened",
  "use.panel.updates":      "Updates panel opened",
  "use.panel.rewind":       "Rewind panel opened",
  "use.panel.net":          "Network panel opened",
  "use.panel.quick":        "Quick settings opened",
  "use.panel.web":          "Playlist web panel opened",
  "use.panel.cards":        "Card picker opened",
  "use.compass.open":       "Compass opened",
  "use.panel.tray":         "Tray panel opened",
  "use.sleep.set":          "Sleep timer set",
  "use.sleep.fired":        "Sleep timer ran to the end",
  "use.web.made.artist":    "Web made from an artist",
  "use.web.made.song":      "Web made from a song",
  "use.web.made.album":     "Web made from an album",
  "use.rule.made":          "Rulez rule made",
  "use.rulezPlaylist.made": "Rulez Playlist made",
  "use.filter.used":        "Library filter changed",
  "use.review.saved":       "Album review written",
  "use.pin.added":          "Pin added",
  "use.pin.played":         "Pinned tile played",
  "use.station.apple":      "Apple station started",
  "use.room.made":          "Room started",
  "use.room.joined":        "Room joined",
  "use.sotd.picked":        "Song of the Day picked",
  "use.present.open":       "Presentation mode opened",
  "use.notes.open":         "Album notes opened",
  "use.fullplayer.open":    "Full-screen player opened",
  "use.grow.hand":          "Card grown by hand",
  "use.drag.drop":          "Drag between cards",
  "use.fulllib.chip":       "Full chip on an album or artist",
  "use.credits.open":       "Song credits opened",
  usageReach:        "Feature reach",
  usageReachLead:    "How many installs used each feature at least once, of the installs that sent their use counts in that week or month. A feature at 0 is listed too. Times are the last 7 days.",
  usageReachName:    "Feature",
  usageReachWeek:    "This week",
  usageReachMonth:   "This month",
  usageReachTimes:   "Times, 7 days",
  usageReachOf:      "{n} installs sent use counts this week, {m} this month",
  usageAgents:       "AI apps and the terminal",
  usageAgentsLead:   "Installs that called each route in the newest week of health reports.",
  usageAgentsRoute:  "Route",
  usageAgentsInstalls: "Installs",
  usageVersions:    "Version mix this week",
  usageVersionsLag:  "Before 1.2.0, an install that updated during the week stays under its old version for that week and month.",
  /* Updates, first starts and Setup.exe downloads (DeetsMusic USAGE-COUNTS.md §12.4) — drafts, for Aditya to edit */
  usageUpdates:      "Updates",
  usageUpdatesLead:  "Per version, every day so far. Waiting: downloaded, not restarted yet.",
  usageUpVersion:    "Version",
  usageUpDownloaded: "Downloaded",
  usageUpApplied:    "Restarted onto it",
  usageUpWaiting:    "Waiting",
  usageUpRollback:   "Rollbacks",
  usageUpSince:      "First day",
  usageInstalls:     "Downloads and first starts",
  usageInstallsLead: "The last {n} days. A download counts when every byte went out. Microsoft's check of the Store link is kept apart.",
  usageInDay:        "Day",
  usageInSite:       "From the site",
  usageInStore:      "From the Store",
  usageInDirect:     "Other links",
  usageInBroken:     "Not finished",
  usageInCheck:      "Store check",
  usageInBot:        "Bots",
  usageInFirst:      "First starts",
  usageSettings:     "Setting shares",
  usageSettingPill:  "Setting",
  usageCross:        "Cross-check",
  usageCrossLead:    "Installs with each pair of values, this week.",
  usageCrossA:       "Rows",
  usageCrossB:       "Columns",
  usageHealth:       "Health",
  usageHealthLead:   "Installs per range of the week's count. {n} reports.",
  usageVersionPill:  "Version",
  usageAllVersions:  "All",
  usageMetric:       "Metric",

  /* The dashboard (support.md, "The dashboard"), added 2026-10-27 and approved by Aditya in chat the same
     day ("remove the ph from everything"). */
  dashOverview:      "Overview",
  dashTab_growth:    "Growth",
  dashTab_releases:  "Releases",
  dashTab_settings:  "Settings",
  dashTab_donate:    "Donate",
  donateTotal:       "Total raised, in dollars",
  donateSave:        "Save",
  donateSaved:       "Saved. The app shows ${n} the next time its Donate panel opens.",
  donateFailed:      "Not saved. Try again.",
  donateSignIn:      "Not saved. Sign in again, then reload this page.",
  donateUnread:      "Could not read the total, so Save is off. Reload this page.",

  /* History (support.md, "The archive" › History). His call 2026-10-30: "Remove the [ph]s
     everywhere". */
  dashTab_history:     "History",
  historyTileFiled:    "Posts filed",
  historyTileDeleted:  "Deleted",
  historyTileMonth:    "Filed this month",
  historyKinds:        "{bugs} bugs · {ideas} suggestions",
  historySources:      "{app} from the app · {web} from the website",
  historyMonthsTitle:  "Posts filed per month",
  historyMonthsLead:   "Deleted posts still count. Deletes are kept from 30 Oct 2026.",
  historyMonth:        "Month",
  historyFiled:        "Filed",
  historyBugs:         "Bugs",
  historySuggestions:  "Suggestions",
  historyApp:          "From the app",
  historyWeb:          "From the website",
  historyDeleted:      "Deleted",
  historyArchiveTitle: "Deleted posts",
  historyArchiveLead:  "Newest delete first. Click one to read its thread.",
  historyDeletedOn:    "Deleted {date}",
  historyFiledOn:      "Filed {date}",
  historyThreadOne:    "1 reply",
  historyThreadMany:   "{n} replies",
  historyThreadNone:   "No replies.",
  historyNone:         "Nothing yet.",
  historyFailed:       "Couldn't load the history. Reload to try again.",
  dashTable:         "Table",
  dashFlagsTitle:    "Needs a look",
  dashFlagsNone:     "Nothing looks off.",
  dashFlagsNew:      "{n} new",
  dashFlagNew:       "New",
  flagRollback:      "{v}: {pct} of restarts onto it rolled back ({n} of {of}).",
  flagHealth:        "{v}: {metric} on {pct} of reports, up from {prev} on {pv}.",
  flagPanics:        "{v}: panics on {n} reports this week.",
  flagFreezes:       "{v}: freezes on {pct} of reports this week.",
  flagFinish:        "Only {pct} of site and Store downloads finished in the last 7 days ({n} of {of}).",
  flagDrop:          "Active installs are down {pct}: {now} a day over the last 7 days, {prev} the 7 before.",
  flagWaiting:       "“{title}” has waited on you {d} days.",
  flagSilent:        "{v}: {pct} of installs played 0 minutes on their last day ({n} of {of}, the last 7 days). Is playback working?",
  tileLastWeek:      "last week {n}",
  tileWeekShare:     "this week is {pct} of it",
  tileNew:           "New installs, 7 days",
  tileVsBefore:      "{pct} vs the 7 before",
  tileLatest:        "On {v}",
  tileLatestSub:     "of this week's installs",
  tilePanicFree:     "Panic-free",
  tilePanicSub:      "freezes on {pct}",
  tileOldest:        "oldest {d} days",
  tileAllAnswered:   "all answered",
  tileOpenBugs:      "Open bugs",
  tileOpenIdeas:     "Open suggestions",
  dashOlder:         "Older",
  dashTotal:         "Total",
  dashFunnelRow:     "{done} of {start} finished · {pct}",
  dashFinishedDaily: "Finished downloads per day, first starts as dots",
  dashRollbackRate:  "{pct} rolled back",
  dashAdoption:      "Restarts onto it, added up day by day",
  dashHeatLead:      "Share of each version's reports with the count above 0, this week. {n} reports.",
  dashHeatNone:      "Nothing counted above 0 this week.",
  dashApple:         "Apple Music calls",
  dashAppleLead:     "Share of reports with any call of each kind, by group and result.",
  dashSharesLead:    "{n} reports this week. The change is against {week}, in points.",
  dashSharesNoPrev:  "{n} reports this week. No week before it to compare.",
  dashPts:           "{d} pts",
  dashPostsWeekly:   "Posts filed per week",
  dashBugsByVersion: "Open bugs per version",
  dashPosts:         "Posts",
  dashWeekOf:        "Week of {date}",

  /* The tiles and the Settings tab, reworded 2026-10-27 for his ask the same day ("unsure
     what 14 and 17 refer to"; "highlight which options are defaults"). No [ph] this session,
     his call the same day ("Don't need [ph]s for this session"). */
  tileActive:         "Active installs",
  tileActiveSub:      "Installs that opened DeetsMusic at least once in each span (UTC)",
  tileToday:          "Today",
  tileWeek:           "This week",
  tileMonth:          "This month",
  tileNewInstalls:    "New installs, last 7 days",
  tileNewInstallsSub: "First starts of a fresh install",
  tileNewest:         "On the newest version",
  tileNewestSub:      "{n} of this week's {of} installs run {v}",
  tilePanicFreeTitle: "Health reports with no panic",
  tilePanicFreeSub:   "{n} reports this week · freezes on {pct}",
  tileNoHealth:       "No health reports this week yet",
  tileWaitingTitle:   "Posts waiting on you",
  tileCapDays:        "Last {n} days",
  tileCapWeeks:       "Last {n} weeks",
  dashSetLead:        "{n} installs sent their settings this week. Each bar splits them by value: the plain part is the default, the colored parts changed it. ▲▼ is the change against {week}, in points.",
  dashSetLeadNoPrev:  "{n} installs sent their settings this week. Each bar splits them by value: the plain part is the default, the colored parts changed it.",
  dashMostChanged:    "Changed most from the default",
  dashChanged:        "{pct} changed it",
  dashSecCount:       "{n} of {of} changed by someone",
  dashAllDefault:     "Everyone on the default: {names}",
  dashDefault:        "default",
  dashValOther:       "another value",
  dashValUser:        "their own",
  dashSettingsOther:  "Other",

  /* The Health tab and the scale tiles (2026-10-30, his ask: "think like a sys admin
     dashboard … making it clear what's being displayed").
     Approved by him the same day ("No ph needed for this session"). */
  dashTab_health:     "Health",
  weekNow:            "{span} (this week)",
  hTitle:             "Week of {span}",
  hLead:              "{n} installs reported · {active} active that week",
  hLeadNoActive:      "{n} installs reported",
  hLeadHint:          "Each install reports a finished week once, during the week after, so a week fills in over the 7 days after it ends. Every number on this tab counts installs, not events. Reports and active installs are separate counts, so they need not match.",
  hAllClear:          "All clear on {of} installs: no panics, freezes, database write failures or rate-limit back-offs",
  hChecksRest:        "None on {of} installs: {names}",
  hLoading:           "Reading the health reports…",
  hNone:              "No health reports in the last {n} weeks.",
  hWeekPill:          "Week",
  hCheck_panics:      "Panics",
  hCheck_freezes:     "Freezes",
  hCheck_dbWriteFails: "Database write failures",
  hCheck_backoffArms: "Apple rate-limit back-offs (429)",
  hCheckOn:           "{n} of {of} installs · {pct}",
  hCheckOff:          "0 of {of} installs",
  hAppleLead:         "One row per kind of call to Apple Music. Installs: installs with at least one successful call. A report gives each count as a range (1–9, 10–99, …), so a call total is the least the reports add up to (the +). Errors: each failed result and how many installs hit it.",
  hAppleCalls:        "Calls",
  hAppleInstalls:     "Installs",
  hAppleOk:           "Successful calls",
  hAppleErr:          "Errors",
  hAppleAll:          "All calls",
  hAppleNoErr:        "none",
  hGroup_library:     "Library reads",
  hGroup_me:          "Account reads",
  hGroup_catalog:     "Catalog reads",
  hGroup_search:      "Search",
  hGroup_write:       "Library writes",
  hGroup_probe:       "Connection checks",
  hClass_net:         "network",
  hLogTitle:          "Log errors and warnings",
  hLogLead:           "Installs that wrote at least one ERROR or WARN line, by the part of the app that wrote it. fe is the window (the front end).",
  hLogErrs:           "Errors",
  hLogWarns:          "Warnings",
  hLogArea:           "Area",
  hLogErr:            "Installs with errors",
  hLogWarn:           "Installs with warnings",
  hLogNone:           "No error or warning lines that week.",
  hWeeksTitle:        "Week by week",
  hWeeksLead:         "Up to 8 weeks, newest first, from the first week with counts. A week keeps filling in for 7 days after it ends. Click a week to show it above.",
  hNoErrs:            "None",
  hWk:                "Week",
  hWkReports:         "Reports",
  hWkActive:          "Active installs",
  hWkPanicFree:       "Panic-free",
  hWkFreezes:         "Freezes",
  hWkTopApple:        "Top Apple error",
  hWkTopLog:          "Top log error",
  hWkOk:              "Apple calls OK",
  hByVersion:         "By version",
  hHeatLead:          "Share of each version's reports for {span} that counted the problem at least once. {n} reports. Successful Apple calls are left out.",
  hAppleGridLead:     "Every group and result: the share of reports with at least one such call.",
  hRawLead:           "Every metric: installs per range of the week's count.",
  tileHealthSub:      "{n} installs reported for {span} · freezes on {pct}",
  tileHealthNone:     "No health reports in the last 8 weeks",
  tileApple:          "Apple Music calls",
  tileAppleSub:       "successful calls, {span}",
  tileAppleErr:       "top error: {what}, {n} of {of} installs",
  tileAppleNoErr:     "no errors",
  flagPanicsW:        "{v}: panics on {n} reports for {span}.",
  flagFreezesW:       "{v}: freezes on {pct} of reports for {span}.",
  relRuns:            "Runs on it this week",
  relDownloadsNote:   "Downloaded counts only updates fetched by v1.2.0 or later. An update from an older version shows only as a restart, so Waiting reads – where Downloaded is below Restarted.",
  hErrTitle:          "Error kinds",
  hErrLead:           "Each error's type and the place in the code it came from, never its message. Installs: how many hit it at least once. To read the place as a source line: npm run errors:where -- <version> <place> in DeetsMusic. Only versions after 1.2.1 send these.",
  hErrWhere:          "Where",
  hErrType:           "Type",
  hErrHow:            "How",
  hErrInstalls:       "Installs",
  hErrVersions:       "Versions",
  hErrNew:            "new",
  hErrNewHint:        "Not in any earlier week on this tab",
  hErrNone:           "No error kinds that week.",
  hHow_window:        "uncaught",
  hHow_rejection:     "promise not caught",
  hHow_console:       "console error",
  hHow_rust:          "panic",
  hErrOther:          "more kinds (past 30 in a week)",
  flagNewErr:         "{v}: a new error, {what} at {where}, on {n} installs ({span}).",

  /* The admin page organized for a one look and depth (his ask, 2026-12-07: "an operations lead
     … one look as well as in depth analysis on the same page"; the Growth tables standardized;
     the Inbox as a list beside a reading pane). Admin page: Claude writes these plainly. */
  dashTab_features:   "Features",
  dashTab_all:        "All data",
  dashAreaClear:      "All clear",
  dashAreaFlags:      "{n} to look at",
  dashAreaOpen:       "Open",
  dashAreaOpenAria:   "Open the {area} tab",
  tileFinish:         "Downloads finished",
  tileFinishSub:      "{n} of {of} started, the last {d} days",
  tileReachTop:       "Most-used feature",
  tileReachTopSub:    "{name}: {n} of {of} installs this week",
  tileReachUsed:      "Features in use",
  tileReachUsedSub:   "of {of} used by an install this week",
  tileFiled:          "Posts filed",
  tileFiledSub:       "the last 7 days",
  tileOpenBugsSub:    "{n} open suggestions",
  usageVersion:       "Version",
  usageShare:         "Share",
  usageInstallsCol:   "Installs",
  usageVersionsOf:    "Shares are of the {n} active installs in {span}.",
  usageSource:        "Source",
  usageFinishRate:    "Finish rate",
  usageStarted:       "Started",
  usageFinished:      "Finished",
  usageReachInstalls: "Installs",
  usageAgentsShare:   "Share",
  usageAgentsOf:      "Shares are of the {n} installs that sent a health report for {span}.",
  usageAgentsWeek:    "Health reports for {span}.",
  inboxSearch:        "Search posts",
  inboxShowCount:     "{label} ({n})",
  inboxPick:          "Pick a post to read it here.",
  inboxRepliesOne:    "1 reply",
  inboxRepliesMany:   "{n} replies",

  /* fine print — the Privacy box, approved by Aditya in chat, 2026-09-14 */
  fineTitle:  "Privacy",
  privacy1:   "Apple sign in is purely on your PC, DeetsMusic can't see anything about your Apple account.",
  privacy2:   "There's no cloud backups or anything yet so no one except Apple gets your play history.",
  privacy3:   "When your app or this page checks a report you sent, the time is noted, so Aditya knows his reply reached you. No ID, no IP address.",
  trademark:  "Apple Music is a trademark of Apple Inc., registered in the U.S. and other countries. DeetsMusic is an independent project. It is not affiliated with, sponsored by, or endorsed by Apple. (But I am unemployed and looking to get into Product-side roles so if we wanna chat Apple (or other service provider), I am so down)"
};
