/**
 * Help. Every page is one short answer, the steps, and a button that goes to the right place.
 *
 * **Bold** words are names you can see on a screen. `npm run check:content` fails if one of them no longer exists in the app,
 * so these pages can't quietly go out of date. **icon:Name** also draws the icon, for buttons that have no words on them.
 * {posy} is whatever the companion is called now.
 */
export type HelpGroup = 'start' | 'listen' | 'goals' | 'write' | 'phone' | 'wrong';
export const HELP_GROUPS: { id: HelpGroup; name: string }[] = [
  { id: 'start', name: 'Start here' }, { id: 'listen', name: 'Listening' }, { id: 'goals', name: 'Goals and habits' }, { id: 'write', name: 'Writing and {posy}' }, { id: 'phone', name: 'Your phone and your data' }, { id: 'wrong', name: "When something's wrong" },
];
export interface Topic {
  id: string; group: HelpGroup; icon: string; title: string; short: string; steps?: string[]; more?: string[];
  /** Where the button goes. With `at`, the real thing is lit up when you get there, and `say` is the line beside it. */
  go?: { label: string; to: string; at?: string; say?: string };
  also?: string[];
  /** Other words people might search for. */
  words: string;
  /**
   * What people write to Posy when they mean this page, as a pattern. Keep each one about the app itself: "set a goal", not "goal",
   * because the chat is mostly feelings, and a manual is the wrong answer to those.
   */
  ask?: string;
}
export const TOPICS: Topic[] = [
  /* ---------- start ---------- */
  { id: 'day', group: 'start', icon: 'sun', title: 'A day with ALTERA', short: 'Listen, do one small real thing, and close the day. Five minutes is enough.',
    steps: ["Open Home and play **Today's Reality Session**.", 'Tap the face that fits under **How are you, honestly?**', "Tick your three priorities as you do them.", 'In the evening, tap **Close the day** and answer two questions.', "Play **Tonight's Reality Session** in bed."],
    more: ["Home changes at six in the evening, so you'll always see the part that fits.", "Missing a day breaks nothing. Just open it again."],
    go: { label: 'See your full day', to: '/day' }, also: ['session', 'routine'], words: 'begin beginner basics tutorial everyday morning evening' },
  { id: 'session', group: 'start', icon: 'headphones', title: 'What a Reality Session is', short: 'A short story, read to you, where the life you want is already ordinary.',
    steps: ['Put your phone down and close your eyes if you can.', 'Picture the small details as you hear them: the room, the light, what somebody says.', 'At the end you get one small thing to do in real life. Tap **Plan it** or **Just add it**, and it joins today’s list.'],
    more: ["It's written to “you,” as if it's happening now, because that's easier to picture than a list of wishes.", 'The same scene is told differently each time.'],
    go: { label: 'Show me', to: '/home', at: 'session', say: "Here it is. Tap it to listen." }, also: ['works', 'player'], ask: 'reality session', words: 'manifest manifestation visualization visualisation reality session story scene' },
  { id: 'works', group: 'start', icon: 'flask', title: 'Does this really work?', short: "Parts of it are well studied, and parts of it are belief. ALTERA tells you which is which.",
    more: ['Making an if-then plan, naming what might stop you, mental rehearsal and gratitude have all been studied. The effects are real but modest, and they work best when you also do the thing.', "The Law of Assumption, scripting, chakras and astrology are traditions. Plenty of people find them helpful for reflection, but there's no good evidence that they make things happen by themselves.", "So nothing here can promise an outcome. It can help you see what you want clearly, and take the next step."],
    go: { label: 'Open Methods', to: '/methods' }, also: ['session', 'plan'], words: 'science scientific evidence proof research legit neuroscience real true believe' },

  /* ---------- listen ---------- */
  { id: 'player', group: 'listen', icon: 'play', title: 'Use the player', short: 'Tap any session to play it. Everything you can change is along the bottom.',
    steps: ['**words:Words** shows the text. Tap a passage to jump to it.', '**sliders:Sound** has the background, volume, speed, pauses and narrator.', '**timer:Sleep timer** stops it for you.', '**repeat:Repeat** starts it again when it ends.', 'Swipe down from the top to keep listening while you do something else.'],
    more: ['It carries on when you lock the phone.', 'The heart keeps a session under **Favourites** in Sessions.'],
    go: { label: 'Show me a session', to: '/home', at: 'session', say: 'Tap it, and the player opens.' }, also: ['voice', 'sleep'], ask: 'player|playback|speed|(?:repeat|rewind) (?:a |the |my )?session', words: 'player speed slower faster pause pauses volume repeat loop words text lyrics' },
  { id: 'voice', group: 'listen', icon: 'mic', title: 'Change the narrator', short: 'Heart, Emma, Jack and Luca each read the whole library.',
    steps: ['Open **Profile**, then **Narrator**.', 'Tap **speaker:Hear** to hear a voice say hello.', 'Tap a name to choose it.'],
    more: ['You can also switch while something is playing. Tap **sliders:Sound**, then scroll down to **Narrator**.', 'Bella and Michael only read words you write yourself.', 'Downloads belong to one narrator, so a new voice needs its own.'],
    go: { label: 'Show me', to: '/profile', at: 'voice', say: 'Tap it to hear everyone and choose.' }, also: ['offline', 'own'], ask: 'narrator|(?:change|choose|switch|pick) (?:the |a |your |to a )*(?:different |new |other )?voice|(?:male|female|italian|american|british) voice', words: 'narrator narrators voice voices accent male female jack luca heart emma bella michael italian american british' },
  { id: 'create', group: 'listen', icon: 'plus', title: 'Make a session that fits', short: 'Choose the theme, length and mood, and ALTERA puts one together.',
    steps: ['Open **Sessions** and tap **Create**.', 'Pick a theme, then a length and a mood.', 'Choose **Immersive** for more detail and longer pauses, or **Light** for just the story.', 'Tap **Play it**.'],
    more: ["Can't decide? **Surprise me** picks one for you.", 'To hear the same scene told a new way, open a session’s page and tap **Tell it differently**.'],
    go: { label: 'Show me', to: '/sessions', at: 'make', say: 'Create is on the left. Tap it to begin.' }, also: ['own', 'playlist'], ask: '(?:make|create) (?:a |my |own |new )*session', words: 'create session sessions theme category mood length custom customise customize' },
  { id: 'own', group: 'listen', icon: 'pencil', title: 'Hear your own words', short: 'Write a scene yourself, and a narrator reads it back to you.',
    steps: ['Open **Sessions** and tap **Write your own**.', 'Write to “you,” as if it’s happening now. Leave an empty line where you want a pause.', 'Tap **Save**, then **Create narration**.'],
    more: ["The first time, it downloads a voice of about 92 MB, and it asks you before it does. After that, it's made on your phone.", 'A journal entry of 20 words or more can become a session too. Open it, tap **dots:More**, then **Turn it into a session**.'],
    go: { label: 'Write one', to: '/write' }, also: ['voice', 'journal'], ask: 'narration|(?:hear|record|narrate) my (?:own )?(?:words|writing|story|script)|write my own', words: 'own words write script scripting narration narrate record personal' },
  { id: 'offline', group: 'listen', icon: 'download', title: 'Listen with no signal', short: 'Download what you want before you go, and it plays in airplane mode.',
    steps: ['Open **Sessions** and tap **download:Downloads** at the top.', 'Choose a narrator.', 'Tick the themes you want, or tap **Select everything**.', 'Tap **Download**, and keep ALTERA open until it’s done.'],
    more: ['All of one narrator is about 60 MB, so Wi‑Fi is best.', '**Keep daily sessions offline** in Profile saves today’s two sessions for you.', 'Everything else in ALTERA already works with no signal.'],
    go: { label: 'Show me', to: '/sessions', at: 'downloads', say: 'Your downloads are in here.' }, also: ['wontplay', 'full'], ask: 'offline|download|airplane mode|without (?:wi.?fi|internet|signal|data)', words: 'offline download downloads airplane plane flight wifi signal internet connection data' },
  { id: 'sleep', group: 'listen', icon: 'moon', title: 'Fall asleep to it', short: 'Sleep sessions are slow, last about 20 minutes, and fade into quiet sound.',
    steps: ['Open **Sessions** and tap **For sleep**.', 'Pick a theme and tap **Play it**.', 'For anything else you play, tap **timer:Sleep timer** and choose when it should stop.'],
    more: ['**Soundscapes** has rain, ocean, forest and softer music. They’re made on your phone, so they never need downloading.'],
    go: { label: 'Play something for sleep', to: '/compose/sleep' }, also: ['player', 'offline'], ask: 'sleep (?:timer|session)|soundscape|rain sound', words: 'sleep asleep insomnia bedtime timer rain ocean noise soundscape soundscapes ambience' },
  { id: 'affirm', group: 'listen', icon: 'quote', title: 'Affirmations', short: 'Lines that sound like a friend talking about you, in the style you like.',
    steps: ['Open **Sessions**, then **Affirmation Studio**.', 'Choose a theme and a style.', 'Tap **bookmark:Save** on the ones that land.', 'Tap **Hear them** to have the set read to you.'],
    more: ['**Evidence** only uses things you’ve really done, from your habits, goals and wins.', '**From your notes** uses what you’ve told {posy}.', 'Tap **Write** to add a line of your own.'],
    go: { label: 'Open the studio', to: '/studio' }, also: ['notebook', 'wins'], ask: 'affirmation', words: 'affirmation affirmations studio compliment compliments mirror' },
  { id: 'playlist', group: 'listen', icon: 'list', title: 'Keep sessions together', short: 'Put sessions in a playlist, and they play one after another.',
    steps: ['In any list, tap a session’s name to open its page.', 'Tap **Add to a playlist**.', 'Choose one, or type a name for a new one and tap **Add**.', 'Your playlists are in **Sessions**. Tap **Play all** to start.'],
    go: { label: 'Open Sessions', to: '/sessions' }, also: ['player', 'sleep'], ask: 'playlist', words: 'playlist playlists favourite favourites favorite favorites queue collection' },

  /* ---------- goals ---------- */
  { id: 'goal', group: 'goals', icon: 'target', title: 'Set a goal', short: 'Say what you want to be true, give it a date, and add one small step.',
    steps: ['Open **Blueprint** and tap **plus:New goal**.', 'Write it in a few words, and choose an area and a timeframe.', 'Choose how to measure it: **Steps and milestones**, or **A number**.', 'Add a step you could do this week.', 'Tap **Set goal**, then tell {posy} what might stop you.'],
    more: ['Your next open step appears in your daily priorities.'],
    go: { label: 'Show me', to: '/blueprint', at: 'newgoal', say: 'Tap the plus to set a goal.' }, also: ['progress', 'plan'], ask: '(?:set|add|make|create) (?:a |my |new )*goal', words: 'goal goals target resolution resolutions blueprint' },
  { id: 'progress', group: 'goals', icon: 'chart', title: 'Update or finish a goal', short: 'Open the goal. Ticking a step or adding a number moves the ring.',
    steps: ['Open **Blueprint** and tap the goal.', 'Tick a step, or type a new total and tap **Update**. Type +1 or +500 to add to it.', 'When it’s done, tap **Mark as finished**.'],
    more: ['Life got busy? **Pause it** keeps it waiting for you.', '**Archive** puts it away but keeps its history.', 'To change the date or the words, tap **edit:Edit goal**.'],
    go: { label: 'Open Blueprint', to: '/blueprint' }, also: ['goal', 'plan'], ask: '(?:update|finish|edit|change|delete|remove|archive|pause|complete) (?:a |my |the )*goal', words: 'progress percent finish finished complete pause archive update milestone milestones' },
  { id: 'plan', group: 'goals', icon: 'umbrella', title: 'Plan for a hard day', short: 'Two questions: what might stop you, and what will you do if it does?',
    steps: ['Open a goal and tap **Make a plan**.', 'Choose what might stop you, or tap **Something else** and use your own words.', 'Choose what you’ll do, then tap **Save my plan**.'],
    more: ['You can do the same when a session ends. Tap **Plan it**.', 'Your plan shows under that step on Home, and {posy} reminds you of it when you say you’re stuck.'],
    go: { label: 'Open Blueprint', to: '/blueprint' }, also: ['goal', 'works'], ask: 'if.then plan', words: 'plan plans obstacle obstacles if-then' },
  { id: 'habit', group: 'goals', icon: 'flame', title: 'Build a habit', short: 'Pick something you could do on your worst day, and tick it from Home.',
    steps: ['Open **Habits** and tap **plus:New habit**.', 'Name it, and choose the days and time.', 'Tap it on Home when you’ve done it.'],
    more: ['Forgot to tick it? Open the habit and tap the day to correct it.', 'A streak only counts the days you chose.'],
    go: { label: 'Show me', to: '/habits', at: 'newhabit', say: 'Tap the plus to add a habit.' }, also: ['goal', 'routine'], ask: '(?:add|track|create|edit|delete|remove|correct|tick|untick) (?:a |my |the |new )*habit', words: 'habit habits streak streaks tick correct' },
  { id: 'routine', group: 'goals', icon: 'layout', title: 'Change today, or every day', short: 'Each day has a theme and a short routine. Both are yours to change.',
    steps: ['On Home, tap **Full day**.', 'Tap the theme at the top right to choose a different one for today.', 'Scroll to your routine and tap **Edit routine** to add, move or turn off steps.'],
    more: ['To choose which theme each weekday gets, open **Profile**, then **Weekly themes**.'],
    go: { label: 'Show me', to: '/home', at: 'fullday', say: 'Tap here to see and change your whole day.' }, also: ['day', 'habit'], ask: '(?:change|edit) (?:my |the |today.s |daily )*(?:routine|focus|theme|priority|priorities)|weekly theme', words: 'routine focus theme themes weekly priorities priority' },
  { id: 'life', group: 'goals', icon: 'sparkles', title: 'Write your 2027 Life Blueprint', short: 'One page about who you are by December, and the life around it.',
    steps: ['Open **Blueprint** and tap the big picture at the top.', 'Tap any part and start writing. It saves as you type.', 'Tap **Turn it into a goal** under a part you want to act on.'],
    more: ['**Hear it read to you** turns the whole page into a session.'],
    go: { label: 'Open it', to: '/blueprint/life' }, also: ['goal', 'notebook'], ask: 'life blueprint', words: 'life blueprint vision identity december' },
  { id: 'wins', group: 'goals', icon: 'trophy', title: 'Wins, vision board and reports', short: 'Proof of how far you’ve come, for the days you forget.',
    steps: ['**Wins** keeps the good things you did, and the kind things people said.', '**Vision board** holds photos and words of the life you want.', '**Reports** shows your week, month and year.'],
    more: ['All three are in **Profile**, under **Your record**.', 'Wins feed your **Evidence** affirmations.'],
    go: { label: 'Show me', to: '/profile', at: 'record', say: 'They’re all together here.' }, also: ['affirm', 'progress'], ask: 'vision board|(?:add|save|log) (?:a |my )*win|(?:see|find|open) (?:my |the )*report', words: 'win wins vision board photo photos report reports statistics stats' },

  /* ---------- write ---------- */
  { id: 'journal', group: 'write', icon: 'book', title: 'Write in your journal', short: 'Choose a card for a question, or start with an empty page.',
    steps: ['Open **Journal** and tap a card.', 'Write as much or as little as you like. It saves as you type.', 'For an empty page, tap **pencil:New entry**.'],
    more: ['Tap **calendar:Show calendar** to find a day, or write for one you missed.', 'Tap **dots:More** inside an entry to add a mood, change the date or delete it.'],
    go: { label: 'Show me', to: '/journal', at: 'prompts', say: 'Pick any card to begin.' }, also: ['own', 'private'], ask: '(?:use|open|find|write in|delete|edit) (?:a |an |my |the )*(?:journal|entry|entries)', words: 'journal diary entry entries gratitude letter scripting' },
  { id: 'posy', group: 'write', icon: 'chat', title: 'Talk to {posy}', short: '{posy} replies using your goals, habits, check-ins and notes. It all happens on your phone.',
    steps: ['On Home, tap {posy}.', 'Say what’s going on, or tap one of the suggestions.', 'Ask “How do I change the narrator?” and {posy} finds the page for you.'],
    more: ['The replies are simple, because nothing is sent to an AI unless you connect your own service.', 'To change {posy}’s name, open **Profile**, tap your name, and edit **Companion’s name**.'],
    go: { label: 'Open the chat', to: '/companion' }, also: ['notebook', 'private'], ask: 'rename you|change your name|(?:use|open) (?:this |the )?chat', words: 'posy companion chat ai rename mascot character' },
  { id: 'notebook', group: 'write', icon: 'notebook', title: 'Teach {posy} about you', short: 'Answer a few questions, and your sessions, affirmations and messages start to fit you.',
    steps: ['Open **Profile**, then **{posy}’s Notebook**.', 'Tap **Ask me five questions**, or **Ask me more**.', 'Tap an answer or write your own. Skip any you don’t like.'],
    more: ['Tap any note to change or remove it.', 'You can tell {posy} what should never come up.', 'Don’t want the daily question? Turn off **One question a day** at the bottom.'],
    go: { label: 'Show me', to: '/profile', at: 'notebook', say: 'Everything you’ve told me is in here.' }, also: ['affirm', 'private'], ask: 'teach you|notebook', words: 'notebook notes questions dream lover personal know' },
  { id: 'astrology', group: 'write', icon: 'sky', title: 'Astrology', short: 'Your chart and today’s sky, worked out on your phone.',
    steps: ['Open **Profile**, then **Astrology**.', 'Add your date, time and place of birth.', 'Tap **calendar:Sky calendar** for moons and retrogrades to come.'],
    more: ['Use it to reflect, never as a reason to wait on something that matters.', 'Prefer not to see it? Open **Profile**, tap your name, and turn off **Show astrology in my day**.'],
    go: { label: 'Open Astrology', to: '/astrology' }, also: ['works', 'private'], ask: 'birth (?:chart|details|time)|(?:turn off|hide|remove) (?:the )?astrology', words: 'astrology chart birth horoscope moon retrograde zodiac transit transits' },

  /* ---------- phone ---------- */
  { id: 'install', group: 'phone', icon: 'phone', title: 'Put it on your Home Screen', short: 'It opens full screen, like any other app, and keeps your things safer than a browser tab.',
    steps: ['Open ALTERA in Safari.', 'Tap the Share button, then **Add to Home Screen**, then Add.', 'Open it from its new icon.'],
    more: ['Safari and the Home Screen app keep separate storage. If you’ve already written things in Safari, save a backup there first, then restore it in the new one.'],
    go: { label: 'See the steps', to: '/profile/install' }, also: ['backup', 'missing'], ask: 'install|home screen|app icon', words: 'install icon app safari homescreen shortcut' },
  { id: 'backup', group: 'phone', icon: 'shield', title: 'Back up, or move to a new phone', short: 'There’s no account, so your backup file is the only other copy.',
    steps: ['Open **Profile**, then **Backup**.', 'Tap **Save a backup** and keep the file somewhere private, like your Files app.', 'On the new phone, open ALTERA and tap **Restore from a backup** on the first screen.'],
    more: ['It includes your goals, journal, notebook and photos. Audio isn’t included, so download that again.', 'The file isn’t locked with a password, so don’t share it.', 'Once a month is a good habit.'],
    go: { label: 'Show me', to: '/profile', at: 'backup', say: 'Tap here to save a copy.' }, also: ['private', 'missing'], ask: 'back ?up|restore (?:my |the |a )*(?:data|things)|(?:move|switch|change|transfer)\\b.{0,24}\\bphone', words: 'backup backups restore transfer icloud export copy' },
  { id: 'private', group: 'phone', icon: 'lock', title: 'Who can see what you write', short: 'Nobody but you, unless you hand someone your phone or your backup file.',
    more: ['There’s no account, no ads and no tracking. What you write is saved on this phone.', 'If you connect your own AI service, it gets what you type in the chat, your name, your goals and habits, and what you wrote under **Who you’re becoming**. It never gets your notebook, journal, check-ins, photos or birth details.', 'ALTERA has no passcode of its own, so keep one on your phone.', 'To remove everything, open **Profile**, then **Backup**, and tap **Erase everything**. That can’t be undone.'],
    go: { label: 'See what’s sent, and when', to: '/profile/ai' }, also: ['backup', 'posy'], ask: 'who can (?:see|read)|private|privacy|passcode|lock (?:the |this )?app|delete (?:my |all )*(?:data|everything)', words: 'private privacy secret safe security passcode password account delete erase tracking' },
  { id: 'look', group: 'phone', icon: 'palette', title: 'Night mode and text size', short: 'Choose Blush, Night, or let your phone decide.',
    steps: ['Open **Profile** and scroll to **Look**.', 'Choose **Auto**, **Blush** or **Night**.'],
    more: ['The words follow your iPhone’s own text size. To change it, open the iPhone’s Settings, then Display & Brightness, then Text Size.'],
    go: { label: 'Show me', to: '/profile', at: 'look', say: 'Auto follows your phone.' }, also: ['install', 'day'], ask: '(?:dark|night) mode|font|text (?:size|bigger)|(?:bigger|larger) text', words: 'night dark light mode appearance colour color font bigger text size' },
  { id: 'update', group: 'phone', icon: 'refresh', title: 'Get the newest version', short: 'Updates arrive by themselves when you open ALTERA with a connection.',
    steps: ['If you see “A new version of ALTERA is ready,” tap **Update**.', 'If you don’t, close ALTERA completely and open it again.'],
    more: ['Your goals, journal and downloads stay.'],
    go: { label: 'Check this phone', to: '/profile/offline' }, also: ['stuck', 'backup'], ask: 'update (?:the |this )?(?:app|altera)|(?:new|latest|newest) version', words: 'update updates version upgrade' },

  /* ---------- wrong ---------- */
  { id: 'silent', group: 'wrong', icon: 'mute', title: 'I can’t hear anything', short: 'It’s usually the volume, or the sound is going to another speaker.',
    steps: ['While it’s playing, turn up the volume with the buttons on your phone’s side.', 'Check that it isn’t playing through headphones or a Bluetooth speaker.', 'In the player, tap **sliders:Sound** and move **Voice** to the right.', 'Open **Narrator** and play a hello. If you hear that, go back and play the session again.', 'Still quiet? Close ALTERA completely and open it again.'],
    go: { label: 'Play a hello', to: '/profile/voice' }, also: ['wontplay', 'stuck'], ask: '(?:can.?t|cannot|don.?t) hear (?:anything|it|the|any|my)|no (?:sound|audio)|(?:sound|audio) (?:isn.t|is not|doesn.t|won.t|stopped)', words: 'sound silent quiet mute muted audio hear speaker bluetooth volume' },
  { id: 'wontplay', group: 'wrong', icon: 'cloud', title: 'A session won’t play', short: 'If it says Streams online, it needs a connection until you download it.',
    steps: ['Check your signal or Wi‑Fi, then tap **Try again**.', 'With no signal, tap **Play a downloaded one**.', 'If it says **Text only**, open its page and tap **Create narration**.'],
    more: ['**On this phone** means it plays anywhere, even in airplane mode.'],
    go: { label: 'See your downloads', to: '/downloads' }, also: ['offline', 'silent'], ask: '(?:session|audio|it) (?:won.?t|doesn.?t|isn.?t|not) (?:play|load)\\w*|(?:can.?t|won.?t) (?:play|load) (?:the |a |my |any |this )*(?:session|audio|it|anything)', words: 'streams online loading preparing playing plays error broken' },
  { id: 'missing', group: 'wrong', icon: 'search', title: 'My things are gone', short: 'You may be in the other copy. Safari and the Home Screen app don’t share storage.',
    steps: ['Open ALTERA the way you first set it up: from its icon, or in Safari.', 'If your things are there, save a backup, then restore it in the one you want to keep.', 'If they aren’t in either, restore your last backup.'],
    more: ['Deleting the app, or clearing Safari’s website data, deletes what was in it. Nobody else has a copy, so regular backups matter.'],
    go: { label: 'Open Backup', to: '/profile/backup' }, also: ['backup', 'install'], ask: 'my (?:journal|entries|data|habits|notes|downloads|goals) (?:is |are |has |have |all |just |been )*(?:gone|disappeared|deleted|vanished|missing)', words: 'missing gone lost disappeared empty vanished deleted recover' },
  { id: 'full', group: 'wrong', icon: 'drive', title: 'My phone is running out of space', short: 'Remove some audio. Your writing and goals stay.',
    steps: ['Open **Sessions**, then tap **download:Downloads**.', 'Under **On this phone**, remove what you’ve finished with, or tap **Remove all audio**.'],
    more: ['You can download any of it again. Narration you made yourself would need to be created again.'],
    go: { label: 'Open Downloads', to: '/downloads' }, also: ['offline', 'backup'], ask: 'out of (?:space|storage)|storage is full|free up (?:some )?space', words: 'space storage full memory' },
  { id: 'stuck', group: 'wrong', icon: 'refresh', title: 'Something looks stuck', short: 'Close it and open it again. Everything you wrote is already saved.',
    steps: ['Swipe up from the bottom and pause, then swipe ALTERA away.', 'Open it again from its icon.', 'If it offers an update, tap **Update**.', 'If it still isn’t right, save a backup before you try anything bigger.'],
    go: { label: 'Open Backup', to: '/profile/backup' }, also: ['update', 'silent'], ask: '(?:app|altera|screen) (?:\\w+ )?(?:crash|froz|freez|glitch)\\w*|(?:app|altera) is (?:stuck|slow|broken|not working)', words: 'frozen freeze crash crashed bug glitch stuck slow blank' },
  { id: 'heavy', group: 'wrong', icon: 'heart', title: 'When it’s more than a bad day', short: 'An app isn’t enough for this, and you don’t have to hold it alone.',
    more: ['Please talk to someone you trust, or someone trained to help.', 'In the Philippines, the NCMH Crisis Hotline is open all day, every day: 1553 from a landline, free of charge, or 0917-899-8727 from a mobile.', 'If you’re in immediate danger, call 911.'],
    go: { label: 'Call 0917-899-8727', to: 'tel:+639178998727' }, words: 'crisis hotline suicide suicidal die depressed depression unsafe emergency hurt' },
];
