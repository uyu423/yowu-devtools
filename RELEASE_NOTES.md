<!--
RELEASE_NOTES.md must be written in English.
-->

# Release Notes

## v1.24.1 (December 2026) - Checked Against Real Libraries

- ✨ The help of SQL Formatter now says how log restoration was checked (real Hibernate 5.6, 6.6, 7.4 and p6spy 3.9.1 logs, run in H2) and what cannot be restored (#84)
- ✨ The help of Properties ↔ YAML now says that the conversion was compared with Spring Boot 4.2.1 (#84)

## v1.24.0 (December 2026) - SQL from Hibernate and p6spy Logs

- ✨ SQL Formatter also restores SQL from logs of Hibernate (JPA) 5, 6 and later, and of p6spy in SingleLineFormat and MultiLineFormat. Values that Hibernate 5 does not log for limit and offset stay as ? (#83)
- ✨ The help of the Time Converter shows how to convert Unix timestamps to ISO 8601 and back, in the tool and in JavaScript, Java, Kotlin and the Linux shell (#82)

## v1.23.1 (December 2026) - Share Pictures

- ✨ A link to a tool, shared in a messenger or on a social network, now shows a picture with the name and icon of that tool (#46)

## v1.23.0 (December 2026) - Smaller First Visit

- ⚡ Fonts load in slices: a page downloads only the parts it needs. In English about 35 kB instead of 1.5 MB, in Japanese about 95 kB instead of 3.5 MB (#80)
- 🐛 Links to related topics that Google shows in place of an ad now have the label "Advertisement", and content that is wider than the ad no longer makes the page scroll sideways (#79)

## v1.22.1 (December 2026) - Undo After a Change of Theme

- 🐛 Ctrl+Z or ⌘Z in an editor still works after the theme has changed, and the cursor and the scroll position stay where they were (#78)

## v1.22.0 (December 2026) - Forms, Touch and Languages

- 🔧 Numbers, dates, sizes and durations that you read follow the language of the page (#72). Results that you copy or export stay as they were
- ✨ Enter runs the request in the address field of API Tester and in the fields of API Diff
- ✨ Enter saves in the dialogs for presets
- 🐛 Running a request with Ctrl+Enter or ⌘Enter no longer adds an empty line to its body in API Tester and API Diff
- ✨ A pasted address or time value loses the spaces around it
- 🔧 Fields for code, tokens and addresses are no longer changed by spell check or auto-capitalization, and the browser suggests no old entries for them
- 🔧 When a preset cannot be saved because a name or address is missing, the cursor moves to that field
- 🔧 On touch devices the keyboard no longer opens by itself when you open the command palette or a dialog, and a double tap no longer zooms in on a button
- 🐛 Buttons, drawers and messages stay clear of the notch and the home indicator of a phone
- 🔧 Scrolling to the end of a list in a dialog or drawer no longer scrolls the page behind it
- 🔧 Names that are cut off show in full when you point at them
- 🐛 The text shared with a link is in the language of the page
- 🔧 Translation by the browser leaves results, code and names of the app as they are
- 🔧 Saved work, settings, share links and results of the tools stay as they are

## v1.21.0 (December 2026) - Safer Saving of Your Work

- 🔧 Typing in a tool with a large input is faster (#70). Your work is saved when you pause for half a second, at the latest after 2 seconds, and at once when you leave the tool or the page. Before, everything was saved again with every key
- 🔧 With the same tool in two tabs, the browser keeps the work of the tab you used last. Each tab goes on showing its own
- 🔧 Every tool keeps a single text of more than a million characters only until you reload or close the page, and tells you so. Before, only JSON Formatter did this, and other tools could fill the storage of the browser
- 🐛 Favorites, recent tools and the theme follow every change in another tab. Before, a change made right after one in this tab could be missed and then overwritten
- 🐛 The theme and the lists also follow when you delete stored data
- 🐛 The messages about the connection and offline use no longer appear again when you change the language
- 🔧 The size of a panel is saved when you let go of its handle
- 🔧 The loading bar at the top is gone. It was never visible: a page opens at once, and a tool that is still loading says so itself
- 🔧 Saved work, settings and share links stay as they are

## v1.20.1 (December 2026) - Readable Examples in Editors

- 🐛 The example text in empty editors is dark enough to read in light mode and light enough in dark mode (#64)

## v1.20.0 (December 2026) - One Layout for the Studios

### Image Studio and Video Studio

- ✨ These tools have the same layout as the others (#63). All tools have it with this version
- ✨ Crop by touch and keyboard: the selection and its corners can be dragged with a finger or moved with the arrow keys, with Shift in larger steps
- ✨ "Run & Export" is the name of the main button in both tools. It stays enabled and says what is missing
- ✨ Errors stand at the action that failed and say what to do. A file that cannot be opened is explained
- 🔧 A step opens when you turn it on. Steps that are off start closed
- 🔧 Fields for size, position and time show their limits. Before, other values were changed silently
- 🔧 "Select All" replaces "Reset" of the crop selection
- 🔧 Presets, share links and saved settings work as before

### Video Studio

- 🐛 The browser's Back button asks before it ends a running export, also if you opened the tool from the home page
- 🐛 Extracting a thumbnail as JPEG, the default format, works again (#77). It never finished before
- 🐛 The corners of the crop selection keep the chosen ratio
- ✨ Extracting a thumbnail can be stopped
- ✨ Settings can be changed while a video is exported. The running export keeps the ones it started with
- ✨ Screen readers announce each stage of an export, from loading the video engine to the finished file
- 🔧 The preview buttons of "Trim" are gone: the video jumps to a time when you select its field
- 🐛 "Reset Tool" ends a running export
- 🐛 After any failed export or thumbnail the video engine is loaded again. Before, this happened only after some errors

### Image Studio

- 🔧 When resizing, the fields accept up to 16,384 pixels for width and height, and say so
- 🐛 Ctrl+C copies the text you have selected instead of the image

### All Tools

- 🔧 The marks of regex groups, sliders and the loading bar at the top have the colours of the design in light and dark mode
- 🔧 Touch screens no longer keep the hover colour of a button after a tap

---

## v1.19.0 (December 2026) - One Layout for the API Tools

### API Tester, API Diff, API Burst Test and cURL Parser

- ✨ These tools have the same layout as the others (#63). Method, address and the main button are in one row. The button turns into "Stop" while requests run
- ✨ If something is missing, the button says so at the field instead of being disabled or showing a short message
- ✨ Parameters, headers and form fields are edited in the same way in all of them, with suggestions for header names
- 🔧 Results stand beside the request from a width of 1280px and below it on smaller screens. Their area keeps its height
- 🔧 Sizes, dates and numbers follow the language of the page. Warnings about cURL commands are translated

### Chrome Extension

- 🔒 **API Diff**: the extension is used only for servers that you have allowed, as in API Tester (#75). Before, it sent every request as soon as it was installed. After a CORS error the tool asks once
- ✨ **API Tester and API Diff**: "Allowed Origins" lists these servers and removes them again
- 🐛 A permission that you remove in the extension is noticed with the next request, without reloading the page

### API Tester

- ✨ Pasting a cURL command offers "Undo" and lists what could not be taken over
- 🔧 Files in form-data are no longer saved in the browser. Their rows stay, choose the files again after a reload

### API Diff

- 🔧 Responses are no longer saved in the browser. Send the request again after a reload
- 🐛 Large responses no longer freeze the page. They are compared in the background, and the table shows 500 differences at a time
- 🐛 An empty list and an empty object count as different
- ✨ The comparison can be resized with keyboard and buttons

### API Burst Test

- 🐛 An address without `http://` or `https://` is no longer accepted. Before, such a test sent its requests to this site
- 🔧 The limit of 1 MB for the body is applied, with a message at the field
- 🔧 Number fields show their limits. Before, other values were changed silently
- ✨ The results show the response times as a bar chart and name the status codes
- 🐛 "Reset Tool" ends a running test

---

## v1.18.0 (December 2026) - Your Keys Are No Longer Saved

### Secret Keys

- 🔒 **JWT Decoder, JWT Encoder and Hash**: the secret key is no longer saved in the browser (#74). It stays while the page is open and is gone after a reload. To keep it, turn on "Remember the key in this browser"
- 🔒 A key saved by an earlier version is removed from the storage when you open the tool. You can still use it until you reload or close the page, and a note tells you so
- 🔒 A share link contains the key only if you choose "Copy with secrets". Existing links with a key open as before
- ✨ The key is hidden until you show it

### Security Tools

- ✨ These tools have the same layout as the others (#63)
- 🐛 **JWT Encoder**: the token always belongs to the input. Before, the old one stayed until the new signature was ready. It also signs on pages without HTTPS
- ✨ **Hash**: "Choose File" is in the header of the text, and a file can be dropped on it. The switch between text and file is gone
- ✨ **Hash**: the check against an expected MAC stands directly below the result
- 🔧 **Hash**: the error of a wrong key stands at the key. The option "Save key in share links" is replaced by the choice in the dialog
- ✨ **UUID and Password Generator**: one row per value, each with a copy button. The ad no longer separates heading and result
- 🔧 **UUID and Password Generator**: a number outside of the limits is not changed silently any more. The field shows the limits
- 🔧 **JWT Decoder**: header and payload are shown as in the JSON viewer
- 🔧 Dates and numbers follow the language of the page

### SQL and Properties to YAML

- ✨ "Choose File" is in the header of the input, and a file can be dropped anywhere on the input. The large drop area is gone

---

## v1.17.3 (December 2026) - Regex Tester Without Frozen Pages

- 🐛 **Regex Tester**: a slow pattern such as `^(a+)+$` no longer freezes the page, also when it comes from a share link or the last visit (#73). The search runs in the background and stops after 2 seconds
- ✨ **Regex Tester**: a stopped search says why, how to fix the pattern, and can be tried again. Changing the pattern or the text starts a new search at once
- 🔧 **Regex Tester**: while a new search is running, older matches are greyed out and the text is not marked, so that an old result cannot be taken for the new one
- 🔧 **Regex Tester**: the list shows at most 2,000 characters of a match or group; the length and the marks in the text are complete. A replacement result of more than 10 million characters is not shown, unless the text itself is that large
- 🔧 **Regex Tester**: browsers that block web workers get a message instead of results

---

## v1.17.2 (December 2026) - Works Without Browser Storage

- 🐛 All pages open when the browser blocks its storage or the storage is full (#76). Before, they could stay blank
- ✨ Changes that cannot be saved are kept until you reload or close the page, and a message tells you once
- 🐛 History, favorites and presets that are damaged or come from a newer version are no longer overwritten
- 🐛 **API Tester, API Diff, Image Studio and Video Studio**: opening a tool in a second tab no longer overwrites history or presets changed in the first
- 🐛 **API Diff**: a history entry that you delete while a request is running stays deleted
- 🐛 Choosing English in a browser set to another language works at once. Before, it could need a reload

---

## v1.17.1 (December 2026) - Share Links Without Secrets

- 🔒 **API Tester, API Diff, API Burst Test and cURL Parser**: before a link with passwords, tokens or cookies is shared, the dialog names them (#74). By default, the link keeps the names and leaves the values empty. Including them is a choice of its own. Before, they were in the link without a warning
- 🔧 Secrets are recognized by the names of headers, parameters and body fields, in the address and in options such as `-u` and `-b` of cURL commands. Under any name and in URL paths, private keys (PEM), JWTs and the tokens of GitHub, Google, OpenAI, Anthropic, Slack, AWS and Stripe are recognized by their format. Check other values yourself
- 🔧 Existing links open as before. They still contain what was shared: replace tokens that you sent in a link

---

## v1.17.0 (December 2026) - One Layout for Ten Tools

### JSON, YAML, Diff, URL, Base64, URL Parser, String Length, Time, Cron and Regex

- ✨ Options, results, errors, copy and download are in the same places in these ten tools (#63). The other tools follow
- ✨ Errors stand directly above the result, and the result area keeps its height
- ✨ Every copy button says what it copies, for example "Copy Host", also to screen readers
- 🔧 Two columns start at a width of 1280px in JSON, YAML and Diff, so that texts have more space with an open sidebar
- 🔧 Texts and markers have more contrast in light and dark mode

### Files

- ✨ **JSON, YAML, Diff and String Length**: "Choose File" is in the header of the input, and a file can be dropped anywhere on the input. The large drop area is gone
- 🔧 A file dropped on the text of the input is loaded with its limits and messages. Before, the editor inserted its text at the pointer

### Single Tools

- 🔧 **JSON**: copy, download and full screen are in the header of the result
- 🔧 **Diff**: added and removed text is underlined or struck through, not only coloured
- 🔧 **Time Converter**: Local and UTC are two buttons side by side, and copy buttons are always visible
- 🔧 **Regex Tester**: presets open in a dialog that closes with Escape. The replacement preview is a switch
- 🐛 **String Length**: errors while loading a URL are shown in the dialog, where the address is entered
- 🐛 **String Length**: numbers follow the language of the page

---

## v1.16.1 (December 2026) - Ads Out of the Way

- ✨ The ad of a tool no longer stands between input and result (#66). It follows below, with more distance to buttons and fields
- ✨ Long results scroll inside their panel, so that the page below does not move
- 🔧 The ad is labelled "Advertisement" in all five languages, and its space is reserved before it loads. The text about revenue is gone
- 🔧 **Time Converter**: the basic formats are in two columns, in a box of their own
- 🔧 **JWT Decoder and Encoder, URL Parser**: parts that belong together stand side by side on large screens
- 🐛 Local and test builds no longer load Google AdSense

---

## v1.16.0 (December 2026) - New Home Page and Sidebar

### Home Page

- ✨ The tools are on the first screen, in 5 groups and with one short line each (#62). The text about the project follows below
- ✨ A search field filters the tools while typing, by name, description and keywords in all five languages. Arrow keys and Enter open a result
- ✨ Favorites and recently used tools come first, if there are any

### Sidebar and Search

- ✨ The sidebar lists the tools in the same groups. The current page is easier to see, and the star is always visible
- ✨ A search button in the sidebar and in the top bar of small screens opens the command palette. Before, it had only the shortcut `⌘K` / `Ctrl+K`
- ✨ Language, theme and the other settings can be reached while the sidebar is collapsed
- ✨ The command palette shows groups and what each tool does, and screen readers announce the selected result
- 🔧 Recent tools leave out favorites and the open tool
- 🔧 The order of the tools is in the settings and applies inside each group. A saved order stays. Without one, the tools have the default order instead of the newest first

### All Pages

- 🔧 The offer to install the app no longer covers the page. It is in the sidebar, or on the home page of small screens
- ✨ A link at the start of each page skips the navigation, and the keyboard focus moves to a tool when it is opened
- 🐛 On phones, the bar of the browser no longer covers the bottom of the page
- 🐛 In dark mode, scrollbars and browser controls such as the date picker are dark too

---

## v1.15.0 (December 2026) - Same Buttons, Fields and Dialogs in All Tools

### All Tools

- ✨ Buttons, options, tabs, dialogs, messages and file areas look and work the same in most places (#61)
- ✨ Every dialog and side panel keeps the keyboard focus, closes with Escape and returns the focus to the button that opened it
- ✨ File selection, presets, history entries, regex matches and studio steps work with the keyboard
- ✨ Help icons open with a click or tap, not only on hover
- ✨ Screen readers announce errors and progress, and which option, tab or section is selected or open
- ✨ Controls are larger on touch screens, and copy buttons confirm with a check mark
- 🔧 Deleting all presets, the history or stored data asks in a dialog. Before, it was a second click or a browser prompt
- 🔧 Selected options have a light blue background. Solid blue is for the main action

### API Tester, API Diff and API Burst Test

- 🔧 Buttons keep their text on small screens
- 🔧 **API Tester**: "Send to API Diff" is a menu with sides A and B, and the actions of a history entry are always visible
- 🐛 **API Diff**: errors while importing presets are shown in the language of the page

### Video Studio

- ✨ The timeline moves with the arrow keys

---

## v1.14.0 (December 2026) - New Base for the Design

- 🔧 The app needs Chrome 111, Edge 111, Safari 16.4 or Firefox 128, or a newer version. It is styled with Tailwind CSS 4 now, which requires them (#60)
- 🔧 A design guide with colours for light and dark mode is the base for the next versions (#59, #60). Pages keep their layout and colours for now
- ✨ With "reduce motion" switched on in the system, the app shows no transitions, moving icons or smooth scrolling
- ✨ Checkboxes and radio buttons have borders with more contrast
- 🔧 The smallest texts, for example in the sidebar, have 12px instead of 9 to 11px
- 🐛 Pages in dark mode no longer start with a white background

---

## v1.13.1 (December 2026) - Cron Parser Works Again

- 🐛 **Cron Parser**: expressions are read again. Since v1.12.2, every expression failed with "no.default.parse is not a function" (#65)

---

## v1.13.0 (December 2026) - SQL Formatter with MyBatis Logs, Properties and YAML Converter

### SQL Formatter (new)

- ✨ Formats and minifies SQL for MySQL, MariaDB, PostgreSQL, Oracle, SQL Server and SQLite, with options for indentation and keyword case (#57)
- ✨ MyBatis placeholders such as `#{id,jdbcType=BIGINT}` and `${name}` stay unchanged
- ✨ Restores SQL from MyBatis logs: the logged parameters replace each `?`, also for batches and for several threads in one log. Values that can be read in more than one way are marked. The result is for reading and debugging, not for building queries
- ✨ SQL that the formatter cannot handle gives a message instead of a damaged result

### Properties and YAML Converter (new)

- ✨ Converts Spring Boot `.properties` files to YAML and back, with lists, map keys in brackets, multiple documents and comments (#58)
- ✨ Shows how Spring Boot reads values such as `0123`, `yes` and `12:30:45`, and puts quotes around text that YAML would read as another type
- ✨ Writes letters outside ASCII as `\uXXXX`, because Spring Boot reads `.properties` files as ISO-8859-1 by default. This can be turned off
- ✨ Warns about duplicate keys, gaps in lists, keys that have both a value and children, and expanded anchors

---

## v1.12.2 (December 2026) - Updated Build Tools and Icons

- 🔧 The app is built with Vite 8. Tools, offline use and supported browsers stay the same
- 🔧 The icons come from Lucide 1, which redrew some of them, for example help, key, link and send

---

## v1.12.1 (December 2026) - Large Documents in JSON Viewer, Exact Numbers in API Tools

### JSON Viewer

- ⚡ Large documents no longer freeze the page. The tree, pretty and minified views render only the part near the visible rows, also for a single very long line
- ✨ The search works in all three views, finds text in closed parts of the tree and steps through the matches with buttons, Enter and Shift+Enter
- ✨ Arrow keys, Home and End move through the tree
- 🔧 Files can have up to 20 MB instead of 50 MB
- 🔧 Input above 1 million characters is no longer saved in the browser, and a note below the input says so
- 🔧 The tree shows strings as they are written in JSON, with escapes such as `\n`

### API Tester

- 🐛 Format and Minify keep every digit of large numbers in the request body. `9007199254740993` was sent as `9007199254740992` after formatting
- 🐛 The response view, its copies and "Open in JSON Viewer" keep these digits too

### API Diff

- 🐛 Differences between long decimals and between numbers such as `1e400` and `1e500` are reported. They counted as identical. In older browsers, this also applied to large integers

---

## v1.12.0 (December 2026) - Faster First Visit

- ⚡ The first visit downloads only the open tool and the chosen language instead of all 21 tools and five languages. That is about 76% less JavaScript for the home page and 52% less for JSON Viewer
- ⚡ Another tool or language starts to load when you point at it or focus it
- 🔧 While a tool loads, its heading is already in place
- 🔧 A tool that cannot be loaded, for example after an update, is requested again. If that fails, the page reloads once and then offers to try again
- 🔧 A language that cannot be loaded leaves the page and your input as they are, and a message says so
- 🔧 The installed app still works offline with every tool and language

---

## v1.11.1 (December 2026) - Exact Numbers in JSON Viewer, Narrow Panels in API Tester

- 🐛 **JSON Viewer**: large integers, long decimals and numbers such as `1e400` keep every digit in all views, copies and downloads. `9007199254740993` became `9007199254740992` without a warning
- 🐛 **API Tester**: parameters, headers and form fields fit into narrow panels. The value field could be outside the visible area
- 🐛 **API Tester / API Diff**: the CORS error dialog closes with Escape, keeps the keyboard focus inside and returns it afterwards

---

## v1.11.0 (December 2026) - Help Below Every Tool, API Tester in Five Languages

### App

- ✨ Every tool now has help below it: what it does, how to use it, examples and common questions. It is available in all five languages, also offline
- ✨ The help names the limits of a tool, such as file sizes and formats. For the API tools it explains CORS, the browser extension and which data goes to the server you enter
- 🔧 After a deploy, search engines that support IndexNow are told which pages changed

### API Tester

- 🌐 Buttons, headings, fields, times in the history and messages about pasted cURL commands are translated. They were English in every language

### Cron Parser

- 🐛 7 as a day of the week, also in ranges such as `5-7`, is reported as invalid for Kubernetes, which only accepts 0 to 6. Auto detection no longer offers Kubernetes for such a schedule. UNIX cron and Jenkins still accept 7 for Sunday

### Password Generator

- 🔒 Every character of the chosen set is equally likely. The first characters of the set were slightly more likely than the others

### Video Studio

- 🐛 The output duration leaves out removed segments only as far as they lie inside the trimmed range, and overlapping ones only once
- 🐛 The format is called WebM (VP8), which is what the exported file contains. The label said VP9
- 🌐 The description no longer mentions splitting a video, which the tool does not do

### cURL Parser

- 🌐 The description no longer mentions masking secrets, which the tool does not do

---

## v1.10.0 (December 2026) - Help Below Three Tools, Headings in Five Languages

### Time Converter / JSON Viewer / JWT Encoder

- ✨ Help below the tool explains what it does, how to use it and common questions, with examples to compare. It is available in all five languages, also offline

### App

- 🌐 The main heading of every page is in the chosen language and says the same as the page title
- 🔧 The command palette finds a tool by its short name and by the heading of its page
- 🔧 Long headings wrap on narrow screens
- 🔧 Search engines and link previews get the language, the name of the tool and the date of the last change of each page

---

## v1.9.1 (December 2026) - Current Signature Results, Complete Split Layouts

- 🐛 **JWT Decoder**: a signature result is only shown for the current token and key. A check that finished late could appear for a newer token or key
- 🐛 **JWT Decoder**: the hint to enter a key is shown while the key is missing, not while a signature is checked
- 🐛 **JSON Viewer / API Tester**: the right panel stays completely inside the page. It was 16px too wide and lost its right border. Saved panel sizes are kept
- 🐛 **Image Studio / Video Studio / API Tester / API Diff / API Burst Test**: keyboard shortcuts work as soon as the image, the result or the button is shown. On a slow device, a shortcut pressed right after that was ignored

---

## v1.9.0 (December 2026) - Titles in Five Languages, Features Below Every Tool

### App

- ✨ Every tool page lists the features of the tool and related tools below it, also offline
- 🌐 Titles and descriptions of all tools and the home page are rewritten in all five languages. The browser tab, search results and link previews show the same title
- 🔧 Pages contain their description, features and links before the app starts, and can be read without JavaScript
- 🔧 The tool name is the main heading of its page, and the headings below it are in order for screen readers
- 🔧 Another tool opens at its top, and the keyboard focus moves there with it
- 🐛 Offline tool pages start from a neutral page instead of the home page

### Hash / HMAC

- 🐛 A digest is only shown, and compared with the expected MAC, for the current input and settings. The previous one stayed until the new one was ready
- 🔧 Files are read and hashed 1 MB at a time, so large files no longer block the page or have to fit in memory
- 🔧 The time limit of 10 seconds is gone, and a new input stops the calculation in progress
- 🔧 The hash library `crypto-js`, which is no longer maintained, is replaced by `@noble/hashes`

---

## v1.8.1 (December 2026) - Complete Timeouts, Narrow Layouts

- 🐛 **API Tester**: the timeout of a direct request covers the response body. A body that stalled kept the request running until it was cancelled
- 🐛 **API Burst Test**: the bars of the latency histogram and the URL input stay inside their cards at every window width from 320px

---

## v1.8.0 (December 2026) - Intact Extension Responses, Keyboard Access

### API Tester / API Diff / API Burst Test with the Chrome Extension

With extension 1.1.0 or later:

- 🐛 Word, Excel, OpenDocument and other binary responses arrive undamaged
- 🔧 Cancelling a request, or leaving the tool or page, also stops it in the extension
- 🐛 The timeout covers the response body, and responses never come from the browser cache
- 🐛 Requests to the same domain at the same time no longer disturb each other

With every version of the extension:

- 🔧 Cancelling ends the wait at once, and a late answer is ignored
- 🔒 Request headers, bodies, URLs and responses are no longer written to the browser console

### API Burst Test

- 🐛 The timeout covers the response body, not only the wait for the headers
- 🐛 The summary cards show their numbers and units completely at every window width
- 🐛 The warning for hidden tabs says that the test runs slower, not that it is paused

### Other Tools

- 🐛 **API Tester**: starred requests stay in the history when its limit is reached
- 🐛 **Image Studio**: dragging a crop handle keeps the chosen aspect ratio
- 🐛 **Cron Parser**: Jenkins schedules in quotes are recognized, and the field breakdown is translated

### App

- 🔧 Panels and editors can be resized with buttons, without dragging
- 🔧 Select lists support the arrow keys, Home, End and typing
- 🔧 The closed mobile menu is hidden from the keyboard and screen readers, and the open one works as a dialog
- 🐛 A waiting update is applied on the next visit in the same tab. Pages kept for the Back button counted as open tabs
- 🌐 Remaining English texts are translated

---

## v1.7.0 (December 2026) - Correct Results in Every Tool

### JWT Encoder / Decoder

- 🐛 RS256/384/512, PS256/384/512 and ES256/384/512 signatures are verified correctly. Valid tokens were reported as invalid
- 🐛 The encoder signs with the algorithm the header names. A header with HS256 could give an unsigned token
- 🐛 A token counts as expired from the second given in `exp`, and tokens with unusual content show a message instead of crashing the page

### Hash / HMAC

- 🔒 A plain hash is never shown as an HMAC. A missing or invalid key is reported
- 🐛 Base64 MACs are compared case sensitively

### API Tester

- 🐛 Requests are sent as the form shows them: edited, disabled and repeated query parameters, form fields and content types are kept
- 🐛 Binary responses are downloaded byte for byte
- 🐛 Share links restore form fields and headers completely, and opening one no longer replaces your saved request
- 🐛 The history keeps query, name and star of a request
- 🔧 Esc cancels a running request
- 🔧 API Diff and API Burst Test receive the content type of the body. A multipart body, which they do not support, is announced as left out

### API Burst Test

- 🐛 Never sends more requests, or sends them faster, than configured
- 🐛 Latency percentiles and requests per second come from all requests instead of a sample or an estimate
- 🐛 Timeouts, blocked runs and errors from the extension are counted and named correctly
- 🐛 The run stops when you leave the page
- 🐛 The `hey` command escapes all special characters

### API Diff

- 🐛 JSON is compared exactly, including integers beyond 2^53 and unusual keys
- 🐛 Repeated query keys are kept, and copied cURL commands are quoted correctly
- 🐛 Direct requests stop after ten seconds, and cancelled runs leave no result behind

### cURL Parser

- 🐛 Commands are read the way a shell and curl read them, including combined options, `-F`, `-G`, `--json` and commands copied for Windows
- 🐛 Query values are decoded once

### JSON / YAML / Text Diff

- 🐛 Large documents work again: their background workers did not start in the published app
- 🐛 **JSON**: `0`, `false`, `null` and `""` are accepted as documents
- 🐛 **YAML**: integers beyond 2^53 keep every digit
- 🐛 **Text Diff**: all views agree with each other, and exported patches work with `patch` and `git apply`

### Cron Parser

- 🐛 Quartz, AWS and Jenkins schedules show the right run times, with support for years, `L`, `W`, `#` and `H`

### UUID / Password

- 🐛 Generated UUID v7 and ULID values are valid
- 🐛 The password strength is based on the symbols in use

### Time Converter

- 🐛 The exact instant is kept when switching time zones, and dates that do not exist are rejected

### Regex Tester

- 🐛 Matches and replacements equal those of the JavaScript engine, including zero-length matches, sticky patterns and group numbers

### URL Tools / Base64 / String Length

- 🐛 **URL Parser**: the port is kept and `+` is decoded as a space
- 🐛 **Base64**: URL-safe input may contain line breaks, and binary data is flagged
- 🐛 **String Length**: emoji and combined characters count as one

### Video Studio

- 🐛 Cut segments are removed from the exported video
- 🐛 Stretched videos are shown in the chosen size instead of the old proportions
- 🐛 Crop, cover, time and file name fields, shortcuts and the Back button work as shown
- 🐛 Broken presets are rejected, and imported presets are added to your own

### Image Studio

- 🐛 Crop areas are correct on rotated and small images
- 🐛 Broken presets are rejected, and imported presets are added to your own

### App

- 🐛 Switching the language keeps what you entered, and a full browser storage no longer breaks a page
- 🐛 A failed copy shows an error in every tool instead of a success message
- 🔧 Dialogs, menus, tooltips, the JSON tree and resize handles work with the keyboard and name themselves to screen readers
- 🌐 Missing and hard-coded texts are translated

---

## v1.6.0 (December 2026) - App Updates, Private Share Links

### App (PWA)

- 🔧 **Rewritten update flow**: the update prompt appears only when a new version is downloaded and ready. Previously it could appear too early, and "Update now" then did nothing
- 🔧 **Automatic update on next start**: choosing "Later" no longer keeps the old version for 24 hours
- 🔧 **Other tabs are never reloaded without asking** when one tab updates
- 🔧 **Calmer install prompt**: shown after a second tool was used, never together with the update prompt; install is always available from the settings menu
- 🔧 **Smaller download**: 2.4 MB instead of 7.2 MB is stored up front; fonts and FFmpeg are cached on first use
- 🐛 Every page, including share links, opens offline

### Share Links

- 🔒 Shared input moved from the URL query to the fragment and is removed from the address before third-party scripts load. Existing links keep working
- 🐛 Share links no longer lose their content when a non-default language is selected

### Tools

- 🐛 **Time Converter**: time zone rows show converted times instead of local time; milliseconds are kept

### Other

- 📊 The hosted site collects aggregate usage statistics with Google Analytics (tool opened, tool used, UI language). Tool input is never sent. Do Not Track and Global Privacy Control are respected
- 🐛 Canonical, hreflang and sitemap URLs point to final addresses

---

## v1.5.1 (December 2025) - API Burst Test

Introducing **API Burst Test**, a browser-based HTTP load testing tool for quick API performance checks. All requests originate from your browser—no server proxy required.

### New Features

- ✨ **API Burst Test Tool**: Simple browser-based load testing

  - **Load Modes**: Total requests (N) or duration (Z seconds) with configurable concurrency
  - **Rate Limiting**: Global QPS or per-worker QPS control
  - **Metrics Collection**: RPS, latency distribution (p50/p90/p95/p99), status codes, error breakdown
  - **Time Series Charts**: RPS, latency, and errors over time visualization
  - **hey CLI Integration**: Copy test configuration as `hey` command for CLI comparison
  - **Chrome Extension**: CORS bypass and cookie inclusion support
  - **Export Options**: JSON, CSV, and summary copy to clipboard

- ✨ **Responsible Use Safeguards**:

  - Required acknowledgment before first test execution
  - Hard limits: max 6 concurrent connections (HTTP/1.1), 50 (HTTP/2), 10,000 requests, 60s duration
  - Collapsible warning banners for responsible use notice and browser limitations
  - Clear performance gap warning (5x+ difference vs CLI tools)

- ✨ **API Tester Integration**:
  - "Send to Burst Test" button in API Tester
  - Transfers URL, method, headers, body, and cookie settings

### Enhancements

- 🔧 **HTTP/2 Mode**: Toggle to increase max concurrency from 6 to 50 (requires server support)
- 🔧 **Beta Badge**: Added to tool header indicating experimental status
- 🔧 **Collapsible Warnings**: Each warning section (Responsible Use, Browser Limitations) collapses independently
- 🌐 **Full i18n Support**: All UI translated to 5 languages (en-US, ko-KR, ja-JP, zh-CN, es-ES)

### Technical

- Core engine with token bucket rate limiter and concurrent request executor
- Metrics calculation: percentiles, histogram buckets, reservoir sampling
- Error classification: timeout, CORS, network, aborted, HTTP 4xx/5xx
- AbortController for clean test cancellation
- Time series data collection at 1-second intervals
- New directories: `src/tools/api-burst-test/`, `src/tools/api-burst-test/core/`

### Privacy & Limitations

- 🔒 All requests sent directly from your browser (your IP visible to target server)
- ⚠️ Browser-based: Results may differ 5x+ from CLI tools (hey, wrk, ab)
- ⚠️ Not suitable for production load testing—use CLI tools for accurate benchmarks
- ⚠️ HTTP/1.1 limited to 6 concurrent connections per domain (browser restriction)

---

## v1.5.0 (December 2025) - Media Tools: Image Studio & Video Studio

Major release introducing **Image Studio** and **Video Studio** tools for browser-based media processing. All processing happens locally in your browser—no data is ever sent to servers.

### New Features

- ✨ **Image Studio**: Complete image editing pipeline

  - **Crop**: Free ratio, fixed ratios (1:1, 4:3, 16:9), custom ratio support
  - **Resize**: Width/height input, aspect ratio lock, resize modes (Contain, Cover, Stretch)
  - **Rotate/Flip**: 90° rotation, horizontal/vertical flip
  - **Export**: PNG, JPEG, WebP formats with quality control
  - Pipeline-based editing: combine multiple operations in one export
  - Drag & drop, file picker, and clipboard paste support
  - Real-time preview with crop overlay
  - Preset management: save, load, export/import presets

- ✨ **Video Studio**: Browser-based video editing powered by ffmpeg.wasm

  - **Thumbnail Extraction**: Extract frame at any timestamp as PNG/JPEG/WebP
  - **Trim**: Set start/end times to extract video segments
  - **Cut (Segment Removal)**: Remove unwanted portions from video
  - **Crop**: Crop video frame with aspect ratio presets
  - **Resize**: Change output resolution with presets (480p, 720p, 1080p, 1440p, 4K)
  - **Export**: MP4 (H.264) and WebM (VP9) formats with quality presets
  - Pipeline-based editing: combine Trim + Crop + Resize in single export
  - Progress indicator with cancel support
  - Preset management: save, load, export/import presets

- ✨ **Pipeline Workflow**: Both tools support combining multiple operations

  - Enable/disable individual steps
  - Collapsible step panels for cleaner UI
  - Step count indicator
  - One-click "Run & Export" execution

- ✨ **Preset System**: Save and reuse your editing configurations
  - Save current settings as named presets
  - Load presets to restore configurations
  - Export all presets to JSON file
  - Import presets from JSON file
  - Privacy-first: presets stored locally only

### Enhancements

- 🔧 **Pretendard Font**: Added as secondary fallback font for better multilingual support

  - Font stack: NanumSquareNeo → Pretendard → Inter → system fonts
  - Improved rendering for Latin characters when NanumSquareNeo lacks coverage

- 🔧 **HTML lang Attribute**: Now dynamically updated based on current locale

  - Proper BCP 47 format: `en-US`, `ko-KR`, `ja-JP`, `zh-CN`, `es-ES`
  - Both static HTML (build) and runtime (SPA navigation) correctly set lang attribute
  - Better accessibility and SEO for international users

- 🌐 **Full i18n Support**: All Media Tools UI translated to 5 languages

  - English (en-US), Korean (ko-KR), Japanese (ja-JP), Chinese (zh-CN), Spanish (es-ES)
  - Pipeline, export, and progress status messages all localized

- ⌨️ **Keyboard Shortcuts**:
  - `⌘/Ctrl + O`: Open file
  - `⌘/Ctrl + Enter`: Run & Export
  - `⌘/Ctrl + Shift + R`: Reset pipeline
  - `⌘/Ctrl + C`: Copy to clipboard (Image Studio)
  - `Esc`: Cancel processing

### Technical

- **Image Processing**: Canvas API with `createImageBitmap()` for efficient decoding
- **Video Processing**: ffmpeg.wasm (single-thread core) running in browser
- **Memory Management**: Automatic cleanup of Blob URLs and ffmpeg FS files
- **Singleton Pattern**: ffmpeg instance reused across operations
- **Progress Tracking**: Real-time progress from ffmpeg logs with time parsing
- New directories: `src/tools/image-studio/`, `src/tools/video-studio/`
- Dependencies: `@ffmpeg/ffmpeg`, `@ffmpeg/util`, `jszip`

### Privacy

- 🔒 All media processing happens in your browser
- 🔒 No files are uploaded to any server
- 🔒 Presets stored in localStorage only
- 🔒 Share links contain settings only (no media data)

---

## v1.4.2 (December 2025) - API Response Diff & Locale-specific SEO

Introducing the **API Response Diff** tool for comparing API responses from two domains, plus **locale-specific SEO** for better international search visibility.

### New Features

- ✨ **API Response Diff Tool**: Compare API responses from two domains

  - Send identical requests to Domain A and Domain B simultaneously
  - JSON response comparison with deep equality (ignoring key order)
  - Side-by-side diff view with field highlighting (yellow for different, red for missing)
  - Diff table showing only different fields with field path and values
  - Response metadata display (Status, Elapsed time, Size)
  - Multiple tabs: Body (JSON Viewer), Headers, Raw, cURL
  - **Domain Presets**: Save, load, export/import domain configurations
  - Chrome Extension integration for CORS bypass (same as API Tester)
  - History management (last 30 executions)
  - URL sharing with current configuration

- ✨ **Locale-specific SEO**: Language-optimized SEO for all tools

  - Tool descriptions and meta tags in 5 languages (en-US, ko-KR, ja-JP, zh-CN, es-ES)
  - Each locale's HTML files include localized meta descriptions
  - Improved search visibility for international users
  - Home page SEO also localized per language

### Enhancements

- 🔧 **Updated Tool Descriptions**: All tool descriptions refined to highlight main features
- 🔧 **i18n Meta Integration**: Build system now imports i18n resources for SEO generation
- 🔧 **Tool ID to i18n Key Mapping**: Automatic mapping between tool IDs and i18n keys

### Technical

- New tool directory: `src/tools/api-diff/`
- Reuses `useExtension` and Extension mode from API Tester
- Comparison utilities: `deepEqualIgnoringKeyOrder`, `findDifferentFields`
- Domain presets stored in localStorage with export/import support
- `vite-plugin-generate-routes.ts` extended to use i18n for locale-specific SEO
- i18n `meta.home` section added for home page SEO

---

## v1.4.1 (December 2025) - cURL Parser & API Tester Integration

Introducing the **cURL Parser** tool and enhanced cURL integration with API Tester.

### New Features

- ✨ **cURL Parser Tool**: Parse and analyze cURL commands

  - Paste cURL commands and view structured breakdown
  - Request Summary with method and URL
  - Query Parameters table with enable/disable toggles
  - Headers table with copy functionality
  - Cookies section with raw string and parsed key-value table
  - Body viewer with JSON pretty formatting
  - Options display (follow redirects, compressed, insecure TLS, basic auth)
  - Warnings for unsupported features (file uploads, shell variables, config files)

- ✨ **"Open in API Tester" Button**: One-click transfer of parsed cURL to API Tester

  - Preserves locale prefix (e.g., `/ko-KR/curl` → `/ko-KR/api-tester`)
  - Automatically fills method, URL, headers, body, and options

- ✨ **API Tester cURL Paste Support**: Paste cURL directly in URL input

  - Auto-detects cURL commands vs regular URLs
  - Automatically parses and fills the form
  - Toast notification on success/failure
  - "Paste as URL" fallback option on parse failure
  - Undo functionality to restore previous state

### Enhancements

- 🔧 **JSON Viewer Integration**: Values that look like JSON show "Open in JSON Viewer" button
- 🔧 **Clickable URLs**: URL values in parsed results are now clickable links
- 🔧 **Collapsible Raw Cookie**: Raw cookie section collapsed by default (expandable)
- 🔧 **URL Decode Display Option**: Toggle to show URL-decoded values
- 🌐 **i18n**: Full internationalization support for cURL Parser (5 languages)

### Technical

- New cURL parsing library at `src/lib/curl/`
- Shell-like tokenizer with quote handling and line continuation
- Supports `-H`, `-d`, `-X`, `-b`, `-F`, `--data-urlencode`, and more
- State transfer via sessionStorage for API Tester integration

---

## v1.4.0 (December 2025) - API Tester & Monorepo Architecture

Major release introducing the **API Tester** tool and migrating to a **pnpm + Turborepo monorepo** architecture.

### New Features

- ✨ **API Tester Tool**: Full-featured HTTP client for testing APIs

  - Support for all HTTP methods (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS)
  - Request builder with query params, headers, and body
  - Multiple body types: none, JSON, form-data, x-www-form-urlencoded, raw
  - Response viewer with syntax highlighting
  - HTTP status code with status text display (e.g., "200 OK", "404 Not Found")
  - **Direct Mode**: Standard fetch requests (subject to CORS)
  - **Extension Mode**: CORS bypass via Chrome Extension

- ✨ **Chrome Extension Integration**

  - Companion extension for CORS bypass
  - Permission management per domain
  - "Include Cookies" option for authenticated requests
  - Extension install button when not detected
  - Detailed error view for debugging

- ✨ **Copy as cURL**: Export requests as cURL commands

### Architecture

- 📦 **Monorepo Migration**: Migrated from single-package to pnpm + Turborepo monorepo
  - `apps/web`: Main web application
  - `apps/extension`: Chrome Extension
  - `packages/shared`: Shared types and utilities
  - Turborepo for efficient build caching

### Enhancements

- 🔧 **Response Viewer**: Show HTTP status text alongside status code
- 🔧 **Extension Status Badge**: Visual indicator of extension connection
- 🔧 **CORS Modal**: Clear guidance on CORS restrictions and solutions
- 🌐 **i18n**: Full internationalization support for API Tester (5 languages)
- 🔀 **Resizable Panels in API Tester**: Drag to resize request/response panels horizontally
- 📤 **Open in Viewer**: Send JSON/YAML responses directly to JSON Viewer or YAML Converter
- 💾 **History Sidebar State Persistence**: Remember open/closed state of history sidebar
- 🔗 **Clickable URLs in JSON Viewer Tree**: URL strings in tree view are now clickable links

### Technical

- Uses `http-status-codes` library for HTTP status text
- Extension uses Manifest V3 with Service Worker
- Shared types between web and extension via `packages/shared`

---

## Extension v1.0.1 (December 2025) - API Tester Enhancement

The first feature release of **Yowu DevTools Companion** Chrome Extension, enhancing the API Tester tool with CORS bypass and cookie handling capabilities.

**New Features:**

- ✨ **CORS Bypass**: Execute cross-origin API requests that would otherwise be blocked by browser security policies

  - Requests executed in extension context, bypassing CORS restrictions
  - Automatic header modification via `declarativeNetRequest` API

- ✨ **Include Cookies Option**: Optionally include browser cookies in API requests

  - Toggle "Include Cookies" checkbox in API Tester (Extension mode only)
  - Uses `credentials: 'include'` for automatic cookie handling
  - i18n support for tooltip (all 5 languages)

- ✨ **Permission Management**: Granular host permission control

  - Explicit permission grant per domain
  - Permission caching in localStorage

- ✨ **Error Details View**: Detailed error information for debugging
  - Collapsible "Show Details" section in response area
  - Includes: error code, message, request URL, method, headers

**Bug Fixes:**

- 🔧 Fixed "Invalid name" error when sending requests with empty header keys

**Technical:**

- Manifest V3 with Service Worker architecture
- Permissions: `storage`, `cookies`, `declarativeNetRequest`
- See `apps/extension/CHANGELOG.md` for full details

---

## v1.3.4 (December 2025) - JSON Viewer & Share UX Improvements

**New Features:**

- ✨ **JSON Viewer Fullscreen Mode**:

  - Added fullscreen toggle button next to the copy button
  - Right panel expands to full width for better viewing of large JSON
  - Press ESC or click toggle again to exit fullscreen

- ✨ **Improved Search UX in JSON Viewer**:
  - Search input now only appears in Pretty mode (where highlighting works)
  - Cleaner UI when using Tree or Minify modes

**Enhancements:**

- 🔧 **Share Modal on Web**:

  - Web browser now shows confirmation modal before copying share link (same as mobile)
  - Modal displays what data will be included in the shared URL
  - Different button text: "Copy Link" (web) vs "Generate Share Link" (mobile)

- 🎨 **Sidebar Design Improvements**:

  - "More coming soon" badge is now center-aligned
  - Added "Suggest a feature" link below the badge
  - Links to [GitHub Issues](https://github.com/uyu423/yowu-devtools/issues) for feature requests

- ⚡ **ResizablePanels Optimization**:
  - Added `expandRightPanel` prop for fullscreen support
  - Reduced resizer padding by 50% for better space efficiency

**Technical:**

- `ResizablePanels.tsx`: New component for flexible panel layouts with expand support
- `ShareModal.tsx`: Added `isMobile` prop for button text differentiation
- `useToolSetup.ts`: Updated share logic to show modal on both web and mobile
- `Sidebar.tsx`: Added external link to GitHub Issues
- i18n: Added translations for `fullscreen`, `exitFullscreen`, `copyLink`, `suggestFeature`

---

## v1.3.3 (December 2025) - PWA Update Notification Fix & SEO Optimization

**Bug Fixes:**

- 🔧 **PWA Update Notification Not Showing**:
  - Resolved conflict between `registerType: 'prompt'` mode and `skipWaiting`/`clientsClaim` settings
  - Update notifications now display correctly in installed PWA after new version deployment
  - Optimized configuration based on vite-plugin-pwa official documentation

**Enhancements:**

- ⚡ **Improved PWA Update Detection**:

  - **Added version.json-based version check** (alongside Service Worker)
    - Auto-generate `/version.json` file at build time
    - Compare server version on app startup for update notification
    - Periodic version check every 5 minutes
  - Auto-check for updates when app receives focus (tab switch, window activation)
  - Immediate update check when coming back online from offline
  - Skip update check when offline (prevents unnecessary errors)
  - Uses `onRegisteredSW` callback (v0.12.8+ recommended approach)

- 🔍 **SEO: Sitemap Priority Optimization**:

  - Applied priority strategy based on real developer search patterns
  - Individual tool pages (en-US): **priority 1.0** (search engine top priority)
  - Locale tool pages: **priority 0.9**
  - Home pages (all locales): **priority 0.8**
  - Developers search directly for "json formatter", "base64 decode" etc., so tool pages prioritized over homepage

- 📖 **PWA Troubleshooting Documentation Overhaul**:
  - Explained relationship between `registerType` option and `skipWaiting`/`clientsClaim`
  - Added guide for resolving update not reflecting issues
  - Added console log meaning explanations
  - Added vite-plugin-pwa official documentation links

**Technical:**

- `vite.config.ts`: Removed `skipWaiting` and `clientsClaim` options (prompt mode compatible)
- `vite-plugin-generate-routes.ts`:
  - Auto-generate `version.json` at build time
  - Defined sitemap priority constants (`TOOL_PRIORITY`, `TOOL_LOCALE_PRIORITY`, `HOME_PRIORITY`)
- `usePWA.ts`: Version-based update check + Service Worker update check in parallel
- PWA troubleshooting guide: Complete documentation overhaul (removed since then)

**References:**

- [vite-plugin-pwa Prompt for update](https://vite-pwa-org.netlify.app/guide/prompt-for-update.html)
- [vite-plugin-pwa Periodic SW updates](https://vite-pwa-org.netlify.app/guide/periodic-sw-updates.html)

---

## v1.3.2 (December 2025) - Cron Parser Advanced

A major Cron Parser enhancement supporting various cron dialects with accurate semantics parsing and improved UI/UX.

**New Features:**

- ✨ **Multi Cron Spec Support**:

  - **Auto** (recommended): Auto-detect by analyzing input
  - **UNIX/Vixie**: Standard 5-field, DOM/DOW OR rule clarification
  - **UNIX + Seconds**: 6-field (includes seconds)
  - **Quartz**: 6-7 fields, `? L W #` advanced operators support
  - **AWS EventBridge**: `cron(...)` wrapper + year field
  - **Kubernetes CronJob**: `@hourly`, `@daily` macro support
  - **Jenkins**: `H` hash token and alias support

- ✨ **Wrapper Normalization**:

  - Auto-extract from `cron(...)`, `cron('...')`, `cron("...")`
  - Remove leading/trailing whitespace/newlines/text
  - Display "Normalized" and "AWS format"

- ✨ **Field Breakdown + Highlighting**:

  - Display cards for Minutes / Hours / DOM / Month / DOW / (Year/Seconds)
  - Color/underline highlighting for input tokens
  - Mutual highlighting on hover (mobile: tap)
  - Badge display for `L/W/#/?/H` special tokens

- ✨ **Enhanced Next Runs Calculation**:
  - "From" base time setting (useful for debugging)
  - Copy buttons for ISO / RFC3339 / Epoch formats
  - Web Worker to prevent UI freezing

**Enhancements:**

- 🔧 **Semantics Clarification**:

  - UNIX/Vixie: Explicit DOM/DOW **OR** rule (not AND!)
  - AWS/Quartz: DOM/DOW simultaneous specification constraint validation
  - Differentiated error messages per spec

- ⚠️ **Automatic Compatibility/Warnings**:

  - UNIX/Vixie: DOM/DOW OR warning
  - Jenkins: `H/3` short period end-of-month irregularity warning
  - AWS: Format/limitations/TZ/DST characteristics
  - K8s: `TZ=` not supported, `.spec.timeZone` recommended

- 🔄 **Conversion Feature** (optional):
  - UNIX(5) ↔ UNIX+Seconds(6)
  - UNIX(5) → AWS (`cron(...)`)
  - Clear warnings for non-convertible/non-equivalent expressions

**Technical:**

- Separate parser modules per spec (`src/tools/cron/parsers/`)
- Auto-detection logic (wrapper, special tokens, field count based)
- Offload next-run calculation to Web Worker
- Add i18n translation keys (`tool.cron.spec.*`, `tool.cron.field.*`, `tool.cron.warning.*`)

**Dependencies:**

| Library                  | Purpose                    | Notes             |
| ------------------------ | -------------------------- | ----------------- |
| `cron-parser` (existing) | Next run time calculation  | UNIX 5/6 fields   |
| `cronstrue` (existing)   | Human-readable description | i18n support      |
| `croner` (under review)  | Quartz advanced syntax     | `L W # ?` support |

**Spec Verification:**

- ✅ UNIX/Vixie DOM/DOW OR rule: [man7.org](https://man7.org/linux/man-pages/man5/crontab.5.html)
- ✅ Quartz `?` required rule: [quartz-scheduler.org](https://www.quartz-scheduler.org/documentation/quartz-2.3.0/tutorials/crontrigger.html)
- ✅ AWS EventBridge constraints: [docs.aws.amazon.com](https://docs.aws.amazon.com/scheduler/latest/UserGuide/schedule-types.html#cron-based)

---

## v1.3.1 (December 2025) - Code Quality & Bug Fixes

**Bug Fixes:**

- 🔧 **JWT Encoder**: Fixed HMAC algorithm (HS256/HS384/HS512) not showing results
  - Corrected conditional logic that prevented `signToken()` from being called

**Refactoring:**

- 🏗️ **New Custom Hooks**:
  - `useToolSetup`: Combines `useTitle` and `useI18n` for consistent tool setup
  - `useLocalStorage`: Generic localStorage hook with cross-tab/component sync
- 🎨 **New Common Components**:
  - `ModeToggle`: Reusable mode toggle button group (URL, Base64, Diff tools)
  - `ResultPanel`: Consistent result display with copy button
- 🌐 **i18n Improvements**:
  - ShareModal now fully internationalized
  - Added ShareModal-related translation keys to all locales
- ⚡ **Performance Optimizations**:
  - Static route generation in App.tsx (moved outside component)
  - Reduced re-renders from route definitions
- 🗑️ **Code Cleanup**:
  - Removed deprecated `shareState` function from `useToolState`
  - Simplified `useFavorites` and `useRecentTools` with `useLocalStorage`
  - Added `i18nKey` field to `ToolDefinition` for explicit i18n mapping
  - Added `getToolI18nKey` helper function

**Technical:**

- Refactored localStorage hooks to use common `useLocalStorage` abstraction
- Improved code organization with consistent patterns across tools
- Better separation of concerns in tool components

---

## v1.3.0 (December 2025) - i18n Internationalization

**New Features:**

- ✨ **Multi-language Support**: Full internationalization support

  - Supported languages: English (en-US), Korean (ko-KR), Japanese (ja-JP), Chinese (zh-CN), Spanish (es-ES)
  - Language selection dropdown in sidebar (above theme toggle)
  - Automatic language detection: URL → localStorage → browser language → en-US fallback
  - Language-specific URLs: `/{locale}/{tool}` (e.g., `/ko-KR/json`)
  - All UI strings referenced from i18n resources (no hardcoded strings)
  - Type-safe translations with `satisfies I18nResource`

- 🎨 **NanumSquareNeo Font**: Beautiful Korean-optimized variable font
  - Variable font support (weight 300-900)
  - Better readability for CJK characters

**Enhancements:**

- 🌐 **i18n Infrastructure**:

  - Custom React Context-based i18n implementation
  - i18n resource files: `src/i18n/{locale}.ts`
  - Namespace structure: `common.*`, `sidebar.*`, `commandPalette.*`, `homepage.*`, `pwa.*`, `tool.{slug}.*`, `meta.{slug}.*`
  - Type-safe translation keys (TypeScript `satisfies` keyword)
  - Missing key fallback to en-US

- 🔗 **URL/Routing**:

  - Language prefix in URLs: `/{locale}/{tool}`
  - Maintain current tool when changing language
  - Preserve URL fragments (share payload) when changing language
  - Sidebar, HomePage, CommandPalette all use locale-aware navigation

- 🏗️ **Build System**:

  - Generate language-specific HTML files for each tool and locale combination
  - Language-specific meta tags (title, description, Open Graph, Twitter Card)
  - Extended sitemap.xml with language-specific URLs
  - Each HTML has proper `<html lang="{locale}">` attribute

- 💾 **Storage**:
  - Language preference saved to localStorage (`yowu-devtools:common:locale`)
  - Restore language preference on app reload
  - Language selection persists across sessions

**UI/UX Improvements:**

- 🔐 **Hash Generator**: Default algorithm changed to SHA-256
- 📱 **PWA Install Prompt**: Updated color scheme to blue theme
- 🆔 **UUID Generator**:
  - Simplified title (UUID/ULID → UUID)
  - Improved UI with type descriptions and "Copy All" button
- 📝 **YAML Converter**: Left/right panels now have consistent heights
- 📊 **Text Diff**: Copy icon moved to right side for better UX
- 🔑 **JWT Encoder**: Default algorithm changed to "None"
- 🔤 **Regex Tester**: Pattern descriptions now support i18n (47 patterns)
- 📅 **Cron Parser**: Human-readable descriptions now localized via cronstrue
- ⭐ **GitHub Stars Badge**: Added to main page footer

**Improvements:**

- 🌍 Better accessibility for international users
- 🔍 Improved SEO with language-specific pages
- 📱 Consistent UI experience across all languages
- 🎨 Language selector UI in sidebar

**Technical:**

- Custom React Context-based i18n implementation (no external library)
- Extended `vite-plugin-generate-routes.ts` for language-specific HTML generation
- `useI18n` hook with `t()` function and `setLocale()` method
- `buildLocalePath()` utility for locale-aware URL construction
- i18n utilities: `getLocaleFromUrl`, `getStoredLocale`, `getBestMatchLocale`
- Build-time type checking ensures translation key consistency

## v1.2.1 (December 2025) - Regex & Hash Enhancement

**New Features:**

- ✨ **Regex Tester**: Test and visualize regular expressions
  - Pattern matching with visual highlights (full matches and capture groups)
  - Named capture groups support (`(?<name>...)`)
  - Group-specific color coding (same group = same color across matches)
  - Replacement preview with `$1`, `$2`, `$<name>` support
  - Flags toggle (g, i, m, s, u, y, d, v)
  - Match list panel with click-to-scroll functionality
  - Performance protection (debounce, backtracking warnings)
  - JavaScript RegExp engine (browser-native)

**Enhancements:**

- 🚀 **Hash/HMAC Generator Improvements**:
  - File hash support: Calculate hash for files (drag & drop or file picker)
  - Base64URL encoding option added (hex, base64, base64url)
  - HMAC key encoding options (raw-text, hex, base64)
  - Random key generation button (WebCrypto generateKey)
  - HMAC verification section: Enter expected MAC → shows match status (OK/Fail)
  - File metadata display (name, size, lastModified)
  - Processing status indicator (loading spinner, progress for large files)
  - Security enhancement: HMAC keys are NOT saved to share links/localStorage by default
  - Algorithm cleanup: SHA-256 and SHA-512 only (removed MD5, SHA-1, SHA-384)

**Improvements:**

- 🔒 Enhanced security for HMAC keys (not shared by default)
- 📁 File-based workflow for hash calculation
- 🎨 Better visual feedback for regex matches and groups
- ⚡ Performance optimizations for regex testing
- 📤 Improved Web Share API text formatting
  - Professional share message format with title, privacy message, and URL
  - Better control over share text order (title → privacy → URL)
  - Cleaner messaging without celebratory wording

**Technical:**

- Extended Hash tool state schema for file support
- Regex tool implementation with overlay highlighting
- HMAC key security policy implementation
- File reading via `file.arrayBuffer()` API

## v1.2.0 (December 2025) - Power-user Release

**New Features:**

- ✨ **Command Palette**: Fast tool navigation with `⌘K` / `Ctrl+K`
  - Search tools by title or keywords (Fuzzy search)
  - Quick actions: Navigate, toggle favorites, access recent tools
  - Mobile support: "Search" button in header
- ✨ **File Workflow**: Drag & drop and file download support
  - Drag & drop files or use file picker to load input
  - Download results as files (`.json`, `.yml`, `.txt`, etc.)
  - Available in JSON, YAML, and Diff tools
  - Worker response ordering guaranteed with `requestId` for large files
- ✨ **Enhanced Share**: Improved sharing experience
  - Shows what data is included in share links
  - Web Share API support for mobile devices
  - Enhanced privacy warnings for sensitive tools (JWT)
  - URL schema versioning for compatibility
- ✨ **PWA Polish**: Complete PWA installation experience
  - All 8 tools added to shortcuts
  - Screenshots for desktop and mobile
  - Improved update notifications and refresh prompts
- ✨ **Version Display**: App version shown in sidebar footer
  - Build-time version injection from `package.json`
  - Version synchronization between package.json and service
- ✨ **New Tools**:
  - Hash Generator: SHA-256, SHA-1, SHA-384, SHA-512, HMAC support (WebCrypto API)
  - UUID/ULID Generator: Generate UUID v4/v7 and ULID with batch generation (up to 100 IDs)
  - URL Parser: Parse and visualize URL components (protocol, host, path, fragment, query parameters) with decoding options and array parameter support

**Improvements:**

- 🎯 Better keyboard navigation with Command Palette
- 📁 File-based workflow for faster iteration
- 🔒 Enhanced privacy controls and warnings
- 📱 Better mobile sharing experience
- 🎨 Improved PWA installation and update UX
- 📊 Version tracking and release notes

**Technical:**

- Extended `ToolDefinition` with `keywords` and `category` fields
- Worker response ordering with `requestId` to prevent race conditions
- Web Share API integration with clipboard fallback
- Build-time version injection via Vite environment variables
- CHANGELOG.md for Git tag-based release notes

## v1.1.1 (December 2025)

**Bug Fixes:**

- 🔧 Fixed HS384 and HS512 signature verification issues in JWT tool
  - Improved signature encoding for large arrays
  - Fixed buffer range handling in signature verification
- 🔧 Fixed JWT encoding algorithm handling
  - Header's `alg` field now takes precedence over separate algorithm selector (JWT standard compliance)
  - Algorithm selector automatically updates header JSON for convenience

**Improvements:**

- 🎨 Improved Toast notification styling for dark mode
  - Toast notifications now match project's color scheme (`gray-800` background, `gray-700` border)
  - Consistent with other UI elements in dark mode

**Technical:**

- Enhanced Base64URL encoding/decoding for better compatibility
- Improved error handling in JWT signature generation

## v1.1.0 (December 2025)

**New Features:**

- ✨ **Enhanced Sidebar**: Recent tools list and favorites for quick access
- ✨ **JWT Tool**: Decode and encode JSON Web Tokens with signature verification
- ✨ **Web App Support**: Install as a Chrome app with PWA features
  - Automatic updates with user-friendly prompts
  - Offline caching with Service Worker
  - Install prompt for easy app installation
- ✨ **Performance Improvements**: Web Workers for large data processing
  - JSON parsing for files > 1MB or 10,000+ lines
  - Text diff calculation for large comparisons
  - YAML conversion for large files

**Improvements:**

- 🎨 Improved offline fallback page design
- 🔔 Update notifications when new versions are available
- 📱 Better mobile experience with PWA support
- ⚡ Faster processing of large datasets without UI freezing

**Technical:**

- Migrated to `vite-plugin-pwa` for better PWA support
- Added `useWebWorker` hook for reusable Worker logic
- Enhanced caching strategies (Network First, Cache First)
- Improved Service Worker management with automatic updates
