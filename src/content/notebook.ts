/**
 * Posy's Notebook: the questions, the answers you can tap, and what each answer unlocks.
 *
 * `line`   is recorded in both narrators' voices and placed inside sessions when that answer is yours.
 * `a`      is how the answer reads in the middle of a sentence. Own words are put in quotation marks instead.
 * `say`    is something Posy might mention later. `write` is a journal question. `{a}` is the answer.
 * `mine`   turns your own words into a line you can read. Own words can't be recorded ahead of time.
 *
 * Nobody's answers are in this file. They're stored on the phone only.
 */
import type { CategoryId } from './parse.ts';

export type Area = 'life' | 'lover' | 'money' | 'praise' | 'comfort' | 'limits';
export interface Choice { id: string; text: string; a?: string; line?: string; say?: string }
export interface Question {
  id: string; area: Area; label: string; ask: string; options: Choice[]; many?: number; own: string; back: string;
  cats?: CategoryId[]; say?: string; write?: string; mine?: string; covers?: string;
}

export const AREAS: { id: Area; name: string; line: string; art: string; use: string; lead: string[] }[] = [
  { id: 'life', name: 'Dream life', line: 'The house, the morning, the ordinary day', art: 'dreamlife', use: 'Your sessions include these details, in your narrator’s voice.', lead: [
    "This next part's yours. You told me about it yourself.", 'And I wrote this one down, because you said it mattered.', 'Oh, and here comes the bit you asked for.'] },
  { id: 'lover', name: 'Your person', line: 'How they treat you, and what they’d never do', art: 'love', use: 'Love sessions include these, and Posy holds people to them.', lead: [
    'And you told me what really matters to you here, so listen.', "I've kept a note of this next one.", 'This part I know, because you told me.'] },
  { id: 'money', name: 'Money', line: 'How you earn, and what enough looks like', art: 'money', use: 'Money sessions include these, and Posy’s advice fits how you earn.', lead: [
    'And here comes the part you described to me.', 'I wrote down what you said about money, by the way.', "You told me what you're working toward. So, picture this."] },
  { id: 'praise', name: 'Compliments', line: 'The ones that stay, and the ones that feel fake', art: 'glowup', use: 'Your affirmations lean this way, and skip the kinds you don’t believe.', lead: [
    "Can I tell you something that's only about you?", "And this one isn't about your life. It's about you.", 'One more thing, and you have to just take it.'] },
  { id: 'comfort', name: 'Hard days', line: 'What helps, and how hard to push', art: 'spirit', use: 'Posy answers differently on a bad day because of these.', lead: [
    'And for the hard days, you have this.', 'I know what helps you, because you told me.', 'Something soft now, straight from my notes about you.'] },
  { id: 'limits', name: 'Off limits', line: 'What should never come up', art: 'freedom', use: 'Posy, your daily sessions and your affirmations stay away from these.', lead: [] },
];

export const QUESTIONS: Question[] = [
  /* ---------- dream life ---------- */
  { id: 'wake', area: 'life', label: 'First thing you see', ask: "It's a good morning, a year from now. What's the first thing you see?", own: 'My dog, already on the bed', covers: 'lifestyle', cats: ['dreamlife', 'lifestyle', 'spirit', 'travel'],
    back: "Oh, I like that. I've put it on the first page.",
    say: "I keep thinking about your good morning, the one with {a}. What's one thing today that belongs in it?", write: 'Your good morning starts with {a}. What does the rest of that day look like, hour by hour?', mine: 'You open your eyes, and there it is: {a}. Just like you told me.',
    options: [
      { id: 'sea', text: 'The sea', a: 'the sea right there', line: "You wake up, and the first thing you see is the sea. It's flat and silver this early. You watch it for a whole minute before you even look for your phone." },
      { id: 'city', text: 'City windows, high up', a: 'the city far below', line: 'You wake up high above the city, and the windows are already pale gold. All that noise is so far down that it sounds like weather. You take your time.' },
      { id: 'green', text: 'Trees and a garden', a: 'leaves at the window', line: 'You wake up to leaves moving behind the glass. Somewhere out there, a bird is being very serious about the morning. You open the window and let all of it in.' },
      { id: 'face', text: 'Someone I love, asleep', a: 'someone you love on the next pillow', line: "You wake up, and there's a face you love on the next pillow, completely asleep, hair everywhere. You don't move. You just look for a while, because you can." },
      { id: 'white', text: 'White curtains and quiet', a: 'white curtains and quiet', line: "You wake up in a quiet white room, with the curtains breathing in and out. Nothing's on the floor, nothing's late, and nobody needs you yet." },
    ] },
  { id: 'house', area: 'life', label: 'Who’s at home', ask: "Who's in the house with you?", many: 3, own: 'My sister, two rooms away', cats: ['family', 'dreamlife', 'friends', 'lifestyle'],
    back: 'Got it. I can already hear what that house sounds like.',
    say: 'You want to come home to {a}. What would make tonight feel one step nearer to that?', write: 'Home, for you, is {a}. What happens there on a normal Tuesday night?', mine: 'You come home to {a}, and it feels exactly as good as you said it would.',
    options: [
      { id: 'me', text: 'Just me, happily', a: 'a place that’s all yours', line: "You come home and it's just you, and it's lovely. Everything's where you left it. You put your music on, a little too loud, and you sing the wrong words." },
      { id: 'two', text: 'Me and my person', a: 'your person in the kitchen', line: `There's a second pair of shoes by the door. Somebody calls out, "I'm in the kitchen," and your whole body relaxes before you've even put your bag down.` },
      { id: 'family', text: 'Family, loudly', a: 'a loud, full house', line: "The house is loud tonight, and it's the good kind. Your family's all talking at once, somebody's looking for the charger, and there's a plate on the table with your name on it." },
      { id: 'pet', text: 'A pet who runs the place', a: 'a pet who missed you', line: "Something small and furry hears your key before anyone else does. By the time you open the door, it's already sitting there, offended that you ever left." },
      { id: 'friends', text: 'Friends, always visiting', a: 'friends at your table', line: "There's always a friend at your table. They've stopped knocking. They know which drawer the good snacks are in, and you like it that way." },
    ] },
  { id: 'place', area: 'life', label: 'Where you live', ask: 'Where is this life, roughly?', own: 'Lisbon, near a tram stop', covers: 'lifestyle', cats: ['dreamlife', 'travel', 'freedom', 'lifestyle'],
    back: "Noted. I'll stop picturing you in the wrong place.",
    say: "You told me where you'd love to live: {a}. Look up one small, real thing about it today.", write: 'Picture it. You already live there: {a}. What did you do this morning?', mine: 'You live the way you described it to me: {a}. Some mornings it still makes you smile.',
    options: [
      { id: 'water', text: 'By the water', line: "You live near the water now. There's a little salt on the windows, and sand in places where sand shouldn't be, and you've stopped trying to fix that." },
      { id: 'city', text: 'In a big city', line: "You live right in the middle of everything. The coffee place knows your order, the night's full of lights, and you still feel like you've got the best secret in the city." },
      { id: 'quiet', text: 'Somewhere quiet', line: 'You live somewhere quiet, where people wave from their gates. At night you can hear how far away the road is. You sleep so well here.' },
      { id: 'abroad', text: 'Abroad', line: "You live in the country that you used to look up at two in the morning. You've got a favorite bench, a transport card, and a neighbor who corrects your accent very kindly." },
      { id: 'near', text: 'Close to where I grew up', a: 'close to where you grew up', line: 'You stayed close to where you grew up, and you chose it. You know the shortcuts. You know who bakes the best bread. And now you have a front door there that belongs to you.' },
    ] },
  { id: 'day', area: 'life', label: 'Your best ordinary day', ask: "Pick the ordinary day you'd never get bored of.", own: 'Market, lunch, nap, paint', cats: ['lifestyle', 'freedom', 'dreamlife', 'health'],
    back: "That's a good day. I'd come.",
    say: 'Your best ordinary day is {a}. Which piece of it could fit into today?', write: 'You told me your best ordinary day is {a}. Write it as if it already happened.', mine: "It's one of your days today: {a}. Nobody had to give you permission.",
    options: [
      { id: 'slow', text: 'Slow morning, work I chose', a: 'a slow morning and work you chose', line: "Your mornings are slow and your work's your own. You start when you're ready, you stop before you're empty, and there's still light outside when you close the laptop." },
      { id: 'people', text: 'Out all day with good people', a: 'a day out with good people', line: "You've been out since ten, with the kind of people who make you louder in a good way. One plan turned into three. Your cheeks hurt, and your phone's been in your bag for hours." },
      { id: 'make', text: 'Making something for hours', a: 'hours of making something', line: "You've spent the whole afternoon making something. You forgot lunch, you forgot the time, and when you finally step back, there it is. It didn't exist this morning." },
      { id: 'move', text: 'Moving, then a long bath', a: 'moving, and then a long bath', line: "You moved today until your mind went quiet. Now there's a long bath, clean pajamas, and that heavy, happy feeling in your legs." },
      { id: 'nothing', text: 'Nothing booked at all', a: 'one with nothing booked', line: "There's nothing in your calendar today. Nothing at all. You change your mind four times about what to do, and every version of it is lovely." },
    ] },
  { id: 'luxury', area: 'life', label: 'What luxury means', ask: 'What does luxury actually mean to you?', own: 'Fresh flowers every Friday', cats: ['lifestyle', 'money', 'freedom', 'travel'],
    back: "Good answer. Most people say what they think they're supposed to.",
    say: "You told me luxury means {a}. What's the small version of that today?", write: 'Luxury, for you, means {a}. Where did you already have a little of it this week?', mine: "{a}. That's your kind of luxury, and it's simply part of your week now.",
    options: [
      { id: 'time', text: 'Time that’s mine', a: 'time that’s yours', line: "This is what rich looks like on you. Somebody asks if you're free on Thursday afternoon, and you are, because your time belongs to you." },
      { id: 'things', text: 'Beautiful things, made well', line: "You own fewer things now, and you love all of them. The bag's going to last ten years. The sheets are the good ones. Every drawer opens like it was made for you." },
      { id: 'food', text: 'Really good food', line: "You order what you actually want, and you don't start with the right side of the menu. It arrives, you take the first bite, and you close your eyes like somebody in a film." },
      { id: 'quiet', text: 'Quiet', line: 'The most expensive thing you own is the quiet. A thick door, soft light, no notifications. You sit in it with your tea, and nobody can get to you unless you let them.' },
      { id: 'go', text: 'Being able to just go', line: "You see a flight on a Tuesday, and you simply go. Your bag was half packed anyway. You've turned into a person who sends postcards." },
    ] },
  { id: 'feel', area: 'life', label: 'How you want to feel', ask: 'How do you want to feel, most days?', many: 2, own: 'Light', cats: ['confidence', 'spirit', 'dreamlife', 'freedom', 'health'],
    back: "I'll keep checking the day against that.",
    say: 'You want to feel {a} most days. So before you add anything to today, ask if it helps with that.', write: 'You said you want to feel {a} most days. When did you last feel it, and what was going on?', mine: 'You wanted to feel {a}. Look how often it turns up these days.',
    options: [
      { id: 'calm', text: 'Calm', line: 'Notice how calm you are. The day had every chance to rattle you, and you just kept moving through it, slow and steady, like you already knew how it ended.' },
      { id: 'lit', text: 'Excited', line: "You've got that feeling again, the one from the night before a trip. Except nothing's about to end. This is just what it's like to wake up in your life." },
      { id: 'free', text: 'Free', line: "Nobody's waiting for you to explain yourself. You can say yes, you can say no, you can leave early, and the evening's still yours." },
      { id: 'proud', text: 'Proud', line: "You catch your own reflection in a dark window, and you think, look at that. You did what you said you'd do. And the feeling doesn't even need an audience." },
      { id: 'loved', text: 'Loved', line: `You feel loved in such an ordinary way now. A saved seat. A message that just says, "Home yet?" Somebody who noticed that you were quiet.` },
    ] },

  /* ---------- your person ---------- */
  { id: 'now', area: 'lover', label: 'Love, right now', ask: 'First, so I don’t put my foot in it. Is there someone already?', own: 'It’s new, and I’m being careful',
    back: "Thank you for telling me. I'll talk about it that way.",
    options: [{ id: 'yes', text: 'Yes, and it’s good' }, { id: 'hard', text: 'Yes, and it’s complicated' }, { id: 'open', text: 'Not yet, and I’d like there to be' }, { id: 'no', text: 'No, and I’m not looking' }] },
  { id: 'wednesday', area: 'lover', label: 'On a boring Wednesday', ask: 'Forget the big gestures. How does your person treat you on a boring Wednesday?', many: 2, own: 'Saves me the last piece of anything', covers: 'love', cats: ['love', 'dreamlife'],
    back: "That's a very good thing to want. It's in ink now.",
    say: 'You want someone who {a}. Notice who already does a little of that today, and do a little of it yourself.', write: 'You want someone who {a}. Who in your life already does that, even slightly?', mine: "It's a boring Wednesday, and your person does it again: {a}. You'd told me that was the thing.",
    options: [
      { id: 'remembers', text: 'Remembers small things', a: 'remembers the small things', line: "You mentioned it once, weeks ago, and you'd forgotten all about it. Your person hadn't. It's there on the counter, on a plain Wednesday, with no speech attached." },
      { id: 'laugh', text: 'Makes me laugh', a: 'makes you laugh', line: "You're busy being annoyed about your day, and then your person does that voice, and you lose it. You're laughing with a fork in your hand. So much for being annoyed." },
      { id: 'checks', text: 'Checks on me, doesn’t hover', a: 'checks on you without hovering', line: `Your phone lights up in the middle of the afternoon. "No need to answer, just thinking of you." And that's really all it is. There's so much room in this love.` },
      { id: 'does', text: 'Does things before I ask', a: 'does things before you ask', line: "You get home braced for the dishes, and they're done. Your charger's by the bed, the laundry's in, and nobody's standing there waiting to be thanked. You say thank you anyway." },
      { id: 'says', text: 'Says it out loud', a: 'says the loving thing out loud', line: `Your person says it out loud, on a Wednesday, with the tap running. "I really love you, you know." And then goes straight back to rinsing the rice.` },
    ] },
  { id: 'never', area: 'lover', label: 'What they’d never do', ask: 'And what would they never do?', many: 2, own: 'Be rude to my friends', covers: 'love', cats: ['love', 'confidence'],
    back: "Underlined twice. I'll remind you if you forget.",
    say: "A reminder from my notes: your person would never {a}. You don't have to make room for anyone who does.", write: 'You said the right person would never {a}. What does it look like when somebody gets that right?', mine: "You told me what your person would never do: {a}. And it's true. You don't even brace for it.",
    options: [
      { id: 'guess', text: 'Make me guess', a: 'make you guess', line: "You don't have to guess with this one. The plan's a plan. The feeling gets said in words. All that energy that went into decoding, you get to spend on your own life." },
      { id: 'shout', text: 'Raise their voice at me', a: 'raise their voice at you', line: "Even when you two disagree, nobody's voice goes up. The room stays safe. You can finish your sentence, you can cry in the middle of it, and it's still safe." },
      { id: 'vanish', text: 'Disappear on me', a: 'disappear on you', line: `Your person doesn't disappear. The busy days still come with a "talk tonight," and then tonight comes, and so does the call.` },
      { id: 'jealous', text: 'Try to make me jealous', a: 'try to make you jealous', line: "You don't get tested here. Nobody's dropping a name just to watch your face. You're the choice, in public and in private, and it's boring in the very best way." },
      { id: 'dreams', text: 'Make my dreams sound silly', a: 'make your dreams sound silly', line: `You say the big dream out loud, the one you usually keep to yourself, and your person just nods and asks, "Okay. So what do we need first?"` },
    ] },
  { id: 'draw', area: 'lover', label: 'What draws you in', ask: 'What draws you in first?', many: 2, own: 'Hands. Don’t ask me why', cats: ['love', 'dreamlife'],
    back: 'Ha. I had a feeling.',
    write: "You told me you're drawn to {a}. How do you feel when you're near that?", mine: "{a}. That's what got you, and it still does.",
    options: [
      { id: 'calm', text: 'Calm, kind eyes', line: "What got you was the calm. Kind eyes that stay on you while you talk, as if there's nowhere better to be tonight and nothing more interesting on." },
      { id: 'drive', text: 'Ambition', line: 'You love watching your person work on something. Sleeves up, completely in it. And then they look up, and see you, and the laptop closes. Every time.' },
      { id: 'funny', text: 'A sense of humor', a: 'a sense of humor', line: "The first thing you noticed was how quickly you laughed. You came home that night with sore cheeks, and you told your friend it was nothing. It wasn't nothing." },
      { id: 'style', text: 'Good style', line: "Your person takes care with things. The good shirt, the clean shoes, a scent you'd know anywhere. Somebody turns to look, and the whole time, your person's looking at you." },
      { id: 'kind', text: 'How they treat strangers', a: 'the way someone treats strangers', line: "You noticed how your person spoke to the waiter, and the guard, and the old lady with the heavy bag. And you thought, oh. So that's how I'd be treated on my worst day." },
      { id: 'mind', text: 'A sharp mind', line: 'You could talk to your person until the lights come on. One question turns into another one, and you walk home with your head buzzing, wanting to look things up.' },
    ] },
  { id: 'argue', area: 'lover', label: 'After an argument', ask: 'You two disagree about something. What happens next?', own: 'A hug first, words later', cats: ['love', 'spirit'],
    back: "That tells me a lot. I'm writing neatly for this one.",
    write: 'After a disagreement, you want {a}. What would you say first?', mine: "You two disagreed, and then it went the way you hoped: {a}. That's how you knew.",
    options: [
      { id: 'night', text: 'We talk the same night', a: 'to talk the same night', line: "You had a disagreement today, and it's already finished. You talked it through before bed, sitting on the kitchen floor, and now you're both eating ice cream out of the tub." },
      { id: 'space', text: 'A little space, then we talk', a: 'a little space, and then a talk', line: `You both took an hour. Nobody slammed anything, nobody kept score. Then there was a soft knock, and a "Can I try that again?" And it was so much better the second time.` },
      { id: 'joke', text: 'Someone cracks a joke', a: 'somebody to break the tension with a joke', line: "You were both being so serious, and then one of you got the giggles. It's very hard to stay in a fight with somebody who's offering you the last dumpling as a peace treaty." },
      { id: 'owns', text: 'They own their part', a: 'someone who owns their part', line: `Your person came back and said it plainly. "I was unfair earlier. I'm sorry." There was no but after it. You didn't have to build a case. You just got to be hugged.` },
    ] },
  { id: 'date', area: 'lover', label: 'Your kind of date', ask: "What's your kind of date?", many: 2, own: 'Bookshop, then noodles', cats: ['love', 'lifestyle', 'travel'],
    back: "Oh, that's a good one. I'm jealous, and I don't even eat.",
    say: 'Your kind of date is {a}. Nobody said you need a second person to have it this week.', write: 'Plan it properly: {a}. Where, when, and what are you wearing?', mine: "It's your kind of date tonight: {a}. Your phone stays in your bag.",
    options: [
      { id: 'dinner', text: 'A long dinner', line: "Dinner was at seven, and somehow it's nearly eleven. The candle's burned down flat, the staff are stacking chairs very politely, and you two are still on the same story." },
      { id: 'new', text: 'Trying something new', line: "Neither of you knew how to do it, and that was the whole point. You were both terrible. There's a photo of it now, slightly blurred, and it's your favorite one." },
      { id: 'in', text: 'A night in', line: "You're staying in tonight. A blanket, something in the oven, a film you'll talk all the way through. People are lining up outside some loud place, and you wouldn't swap." },
      { id: 'drive', text: 'A drive with good music', line: "You're in the passenger seat with the windows down and the good playlist on. You have no idea where you're going. One hand's on the wheel, and the other one's found yours." },
      { id: 'walk', text: 'A walk that goes on too long', line: `It was supposed to be a short walk. You've passed the same corner twice, the streetlights have come on, and neither of you wants to be the one who says, "Should we head back?"` },
    ] },
  { id: 'loved', area: 'lover', label: 'How you know you’re loved', ask: "How do you know when you're loved?", many: 2, own: 'They save me a seat', cats: ['love', 'friends', 'family'],
    back: "I'm keeping that one somewhere safe.",
    say: "You feel loved through {a}. Tell one person that today. They can't guess.", write: 'You feel loved through {a}. Who gave you some of that lately?', mine: "You know you're loved, because of this: {a}. It's there on the plain days, too.",
    options: [
      { id: 'words', text: 'Words', line: "There's a note in your bag today. Four lines, terrible handwriting, and it says exactly what somebody sees in you. You read it on the stairs, and then you read it again." },
      { id: 'time', text: 'Time together', line: `Your person put the phone in a drawer tonight. An actual drawer. "You've got me until Monday," they said, and you felt it all the way down.` },
      { id: 'touch', text: 'Touch', line: "There's a hand on your back as you move through the crowd. A kiss on the forehead on the way past. You don't decide to lean in anymore. You're just already leaning." },
      { id: 'help', text: 'Help I didn’t ask for', a: 'help you didn’t ask for', line: "You were tired, and you didn't say so. And the laundry got folded, and the tank got filled, and there was a glass of water by the bed. That's how you know." },
      { id: 'gifts', text: 'Small, thoughtful gifts', line: "It's a tiny thing in brown paper. It can't have cost much. But it's so exactly you that you have to laugh, because somebody's really been paying attention." },
    ] },

  /* ---------- money ---------- */
  { id: 'earn', area: 'money', label: 'How you earn now', ask: 'How do you make your money at the moment?', many: 2, own: 'Online selling and weekend shifts', cats: ['money', 'career', 'business'],
    back: "Good to know. I'll stop giving you advice meant for somebody else.",
    options: [
      { id: 'job', text: 'A job', say: 'Since you’re on a salary, here’s the easiest win there is: one small transfer to savings, set for the day your pay lands.', line: "Payday comes, and you don't hold your breath anymore. You do good work, you get paid for it, and part of it walks straight into your savings before you've even had coffee." },
      { id: 'clients', text: 'Clients or freelance work', say: 'Since you work with clients: send the invoice or the follow-up today, while they still remember how good it was.', line: `There's a message from a client this morning. "We'd love to book you again." You check your calendar, you name your price, and you don't add a single sorry.` },
      { id: 'own', text: 'My own business', say: 'Since it’s your own business, look at one number today: what came in this week. Just look. No verdict.', line: 'Another order came in while you were in the shower. Your own thing, with your name on it, doing its job without you standing over it.' },
      { id: 'study', text: 'I’m studying, with some help', say: 'Since you’re studying, tiny counts. One small pot that you don’t touch is already a money habit.', line: "You're still learning, and your money's learning right along with you. You know what comes in, you know what goes out, and there's one little pot that you're not touching." },
      { id: 'between', text: 'I’m between things', say: 'Since you’re between things, today’s job is small: protect what you’ve got, and send one message that could open a door.', line: "You're between things, and you're not in pieces. You've got a list, a number, and a plan for the week. And this time, you're the one doing the choosing." },
    ] },
  { id: 'want', area: 'money', label: 'How you’d love to earn', ask: "And how would you love to make it?", many: 2, own: 'Teaching people to bake', covers: 'career', cats: ['career', 'business', 'money', 'freedom', 'academic'],
    back: 'I can see it. Annoyingly clearly, in fact.',
    say: "You'd love to make your money from {a}. What's fifteen minutes toward that, today?", write: 'You make your money from {a} now. Describe your Monday.', mine: 'You make your money from {a} now. You still say it out loud sometimes, just to hear it.',
    options: [
      { id: 'own', text: 'Running my own thing', a: 'running your own thing', line: "It's yours. The idea, the name, the keys to the whole thing. You sit down at your own desk on a Monday morning, and the only person you report to is also making the coffee." },
      { id: 'expert', text: 'Being the expert they book', a: 'being the expert people book', line: "They didn't shop around. They asked for you by name. You listen, you tell them what you'd do, and you can hear them writing it down." },
      { id: 'create', text: 'Creative work', line: "You made it from nothing but your own head, and somebody paid for it, happily. The money lands, and you still can't quite get over that this is the job." },
      { id: 'job', text: 'A great job, good people', a: 'a great job with good people', line: `You've got a boss who says, "I trust you on this," and means it. Kind people, a fair salary, and a Friday that really does end on Friday.` },
      { id: 'asleep', text: 'Money that grows by itself', a: 'money that grows by itself', line: "You check your account over breakfast, and it grew while you were sleeping. It isn't magic. It's all those quiet decisions you made, still working away without you." },
    ] },
  { id: 'enough', area: 'money', label: 'What lets you relax', ask: "What would let you relax about money? An amount is good. So's a feeling.", own: '₱60,000 a month, and no surprises', covers: 'money', cats: ['money', 'freedom'],
    back: "So that's the finish line. Good. Now we know what we're walking toward.",
    say: 'Your finish line for money is {a}. One small move toward it today, even if it’s small enough to make you laugh.', write: 'Once you have {a}, what do you stop doing the very next day?', mine: 'You got there: {a}. You told me that was the line, and your shoulders came down.',
    options: [
      { id: 'bills', text: 'Every bill paid, no counting days', a: 'every bill paid on time', line: "The bills are paid. All of them, on time, without you counting the days. You put the phone down and feel your shoulders drop, because there's nothing left to hold up." },
      { id: 'saved', text: 'Six months saved', line: "There are six months sitting in that account, and they've got one job, which is letting you sleep. Anything could happen on Monday, and you'd be fine." },
      { id: 'family', text: 'Enough to help my family', a: 'enough to help your family', line: "You sent money to your family today, and you didn't have to do the math first. All you got back was a thumbs up and a photo of dinner. It made your whole week." },
      { id: 'no', text: 'Enough to say no', line: `Somebody offers you work that you don't want, and you say, "Thank you, but no." That's the whole conversation. No panic afterward. That's what your savings are for.` },
      { id: 'loose', text: 'Not checking prices', a: 'a day out without checking prices', line: "You're out with people you love, somebody asks who's paying, and you just reach for it. No quick sum in your head. You're still talking while you tap the card." },
    ] },
  { id: 'first', area: 'money', label: 'First thing you’d do with it', ask: "The money's there. What's the first thing you do?", own: 'Fix my mother’s roof', cats: ['money', 'freedom', 'dreamlife', 'travel'],
    back: 'That says something nice about you, you know.',
    say: "You told me that with the money there, you'd {a} first. Find out what that really costs today, and write it down.", write: "First, you'd {a}. What does the morning after feel like?", mine: 'You did it first, like you said you would: {a}.',
    options: [
      { id: 'debt', text: 'Clear a debt', line: "You made the last payment today. You watched the balance hit zero, and then you refreshed it, just to see it again. That one's closed. It's really closed." },
      { id: 'family', text: 'Treat my family', a: 'treat your family', line: "You took your family out, somewhere with proper napkins, and you'd already paid before anybody could argue. Somebody pretended to be cross about it, and then kept the menu." },
      { id: 'move', text: 'Move somewhere better', line: "You've got the keys in your hand. There's nothing in there yet but light, and one box with a kettle in it. You walk through every room and say what goes where." },
      { id: 'trip', text: 'Book a trip', line: 'You booked it. Real dates, a window seat, and a little folder on your phone with the name of the place. You keep opening the folder, just to look.' },
      { id: 'grow', text: 'Put it somewhere it can grow', a: 'put it somewhere it can grow', line: "You didn't spend it. You planted it. It looks like nothing at all right now, which is exactly how you know that you were patient." },
    ] },
  { id: 'tight', area: 'money', label: 'When money feels tight', ask: 'When money feels tight, what do you tend to do?', own: 'Make a spreadsheet and cry on it',
    back: 'No judgment, truly. It helps me know where to stand.',
    options: [
      { id: 'avoid', text: 'Avoid looking', say: 'You told me you avoid looking when it’s tight. So let’s look together. Open it, read one number, close it. That’s the whole task.' },
      { id: 'loop', text: 'Overthink it', say: 'You told me you overthink when it’s tight. So write the number down once, choose one move, and then you’re done for today.' },
      { id: 'work', text: 'Overwork', say: 'You told me you overwork when it’s tight. So here’s the rule: one focused hour on it, and then you stop and eat something.' },
      { id: 'spend', text: 'Spend anyway', say: 'You told me you spend when it’s tight, which is very human. Leave it in the basket until tomorrow. If you still want it then, we’ll talk.' },
      { id: 'ask', text: 'Ask someone for help', say: 'You told me you ask for help when it’s tight. That’s a strength. So who’s the first person you’d call?' },
    ] },

  /* ---------- compliments ---------- */
  { id: 'kind', area: 'praise', label: 'Compliments that stay', ask: 'Which compliments stay with you for days?', many: 2, own: 'When somebody notices my cooking',
    back: 'Perfect. Prepare to be told.',
    options: [{ id: 'l', text: 'About my looks and style' }, { id: 'm', text: 'About my mind' }, { id: 'e', text: 'About how hard I work' }, { id: 'h', text: 'About my heart' }] },
  { id: 'tone', area: 'praise', label: 'How to say it', ask: 'And how should I say them?', own: 'Quickly, before I can argue',
    back: 'Understood. Adjusting my voice.',
    options: [{ id: 's', text: 'Softly' }, { id: 't', text: 'With some teasing' }, { id: 'b', text: 'Boldly, no cushioning' }] },
  { id: 'fake', area: 'praise', label: 'Ones that feel fake', ask: 'Which ones make you roll your eyes?', many: 5, own: 'Words you can’t stand, with commas',
    back: 'Crossed out. You won’t hear those from me.',
    options: [{ id: 'looks', text: 'Anything about my looks' }, { id: 'work', text: 'Anything about working hard' }, { id: 'compare', text: 'Being compared with others' }, { id: 'over', text: 'Over-the-top ones' }, { id: 'strong', text: 'Being called strong or brave' }] },
  { id: 'known', area: 'praise', label: 'What people come to you for', ask: 'What do people come to you for?', many: 2, own: 'Directions. Always directions', cats: ['confidence', 'career', 'friends', 'academic', 'family'],
    back: 'I can see why. I’d come to you for that too.',
    say: 'People come to you for {a}. Today, give yourself some of it too.', write: 'People come to you for {a}. When did you notice you were good at that?', mine: 'People come to you for this: {a}. They could go to plenty of people, and they pick you.',
    options: [
      { id: 'advice', text: 'Advice', line: "People bring you their hard questions. You don't rush them, and you don't make it about you. And then you say one sentence, and they go quiet, because that was it." },
      { id: 'laugh', text: 'A laugh', line: "You make people laugh when they didn't think they had one in them. The room's lighter when you've been in it, and they notice when you go." },
      { id: 'calm', text: 'Calm', line: 'When it all goes sideways, people look around for you. You lower your voice, you pick up one thing, and everybody else remembers how to breathe.' },
      { id: 'done', text: 'Getting things done', a: 'a steady pair of hands', line: "People hand it to you, and then they stop worrying. That's a lovely thing to be. You said you'd do it, so in everybody's mind it's already done." },
      { id: 'taste', text: 'Good taste', a: 'your good taste', line: `People send you two photos and ask, "Which one?" because they trust your eye. You know straight away, and you can always say why.` },
    ] },
  { id: 'proud', area: 'praise', label: 'Quietly proud of', ask: 'What are you quietly proud of?', many: 2, own: 'I learned to drive at thirty', cats: ['confidence', 'career', 'academic', 'business', 'glowup', 'health'],
    back: "Good. You should be, and I'm going to bring it up.",
    say: "Don't forget that you're quietly proud of {a}. So am I, and I'm less quiet about it.", write: "You're quietly proud of {a}. Tell the story of one hard day in the middle of it.", mine: "You told me you're quietly proud of this: {a}. I think about that more than you'd guess.",
    options: [
      { id: 'far', text: 'How far I’ve come', a: 'how far you’ve come', line: 'I think about how far you have come, and I think about it more than you do. The person you were three years ago would want to sit next to you and ask how on earth you did it.' },
      { id: 'made', text: 'Something I made', a: 'something you made', line: "You made something that wasn't there before. You can point at it. It was an idea in your head for a while, and then one normal week, you went and did it." },
      { id: 'care', text: 'How I look after people', a: 'how you look after people', line: `The way you look after people is so quiet that they sometimes miss it. I don't. I see the extra plate, and the saved seat, and the text that says, "Home safe?"` },
      { id: 'kept', text: 'That I kept going', a: 'the fact that you kept going', line: "You kept going when it would've been completely fair to stop. There wasn't any music. Nobody clapped. You just got up and did the next bit." },
      { id: 'taught', text: 'Something I taught myself', a: 'something you taught yourself', line: "You taught yourself that. No teacher, no deadline, just you being stubborn at a screen at midnight. I don't know how you talk about it so casually." },
    ] },
  { id: 'hear', area: 'praise', label: 'What you’d like to hear more', ask: 'What do you wish people said to you more?', many: 2, own: 'Take your time', cats: ['confidence', 'spirit', 'health', 'glowup', 'family', 'friends', 'academic', 'travel'],
    back: "Then I'll say it. Not right now, you'd see it coming.",
    say: "You told me you don't hear this enough, so I'll start: {a}", mine: "{a}. You don't hear that enough, so I'm saying it, and I mean it.",
    options: [
      { id: 'proud', text: '“I’m proud of you”', a: '“I’m proud of you.”', line: "I'm proud of you. And I don't mean when it's finished. I mean now, in the middle of it, with the messy hair and the half-done list." },
      { id: 'rest', text: '“You can rest now”', a: '“You can rest now.”', line: "You can rest now. You did enough today, even counting the bits that didn't happen. Put it down. It'll still know your name in the morning." },
      { id: 'trust', text: '“I trust you”', a: '“I trust you.”', line: "I trust you with this. You don't need to show me the plan. You've been careful, you've been thinking, and whatever you decide, you'll handle what comes after." },
      { id: 'right', text: '“You were right”', a: '“You were right.”', line: 'You were right, you know. You saw it early, you said it kindly, and you let time do the arguing. I just thought somebody should say so.' },
      { id: 'missed', text: '“I missed you”', a: '“I missed you.”', line: "I missed you. Nothing was wrong, it was all just a bit less fun without you in it. That's what you do to a room." },
    ] },

  /* ---------- hard days ---------- */
  { id: 'badday', area: 'comfort', label: 'On a bad day', ask: 'Bad day. What do you need from me?', own: 'Ask me about something else',
    back: "Okay. I'll remember that when it matters.",
    options: [{ id: 'joke', text: 'Make me laugh' }, { id: 'quiet', text: 'Be quiet with me' }, { id: 'plan', text: 'Give me a plan' }, { id: 'proof', text: 'Remind me what I’ve done' }] },
  { id: 'soothe', area: 'comfort', label: 'What actually helps', ask: 'What actually helps, when you remember to do it?', many: 3, own: 'Cleaning one drawer', cats: ['spirit', 'health'],
    back: "Lovely. I'll hand these back to you when you forget.",
    write: 'You told me {a} helps when things are heavy. When did it last work?', mine: 'You did the thing that helps: {a}. And it helped, the way it does.',
    options: [
      { id: 'bath', text: 'A shower and clean sheets', line: "You've had your shower, the sheets are clean, and you smell like the good soap. Today's gone down the drain with the rest of it." },
      { id: 'food', text: 'Something good to eat', line: "There's a hot bowl in your hands. You don't have to talk. You take one spoonful, and then another, and slowly you come back to yourself." },
      { id: 'walk', text: 'A walk', line: "You went for a walk, just around the block, and then around it once more. The air did what it does. The problem's the same size, but you got bigger." },
      { id: 'music', text: 'Music', line: 'Your song came on, the one that works. You let it play the whole way through, and by the last chorus your shoulders had already let go.' },
      { id: 'person', text: 'Talking to one person', line: `You called the one person who gets it. You didn't have to start from the beginning. They said, "Oh no, tell me," and you were already halfway better.` },
      { id: 'sleep', text: 'Sleep', line: 'You let yourself sleep. No alarm, no guilt, the phone in another room. And in the morning it was the same life, with the volume turned down.' },
    ] },
  { id: 'push', area: 'comfort', label: 'How hard to push', ask: 'How hard am I allowed to push you?', own: 'Push, but bring snacks',
    back: 'Deal. Tell me if I get it wrong.',
    options: [{ id: 'soft', text: 'Gently, please' }, { id: 'straight', text: 'Just be straight with me' }, { id: 'boss', text: 'Boss me around' }] },

  /* ---------- off limits ---------- */
  { id: 'off', area: 'limits', label: 'Never bring up', ask: 'Is there anything I should never bring up?', many: 9, own: 'Names or words, separated by commas',
    back: 'Done. You won’t hear about it from me unless you bring it up first.',
    options: [{ id: 'body', text: 'My weight or body' }, { id: 'past', text: 'Past relationships' }, { id: 'family', text: 'Family' }, { id: 'debt', text: 'Debt and bills' }, { id: 'kids', text: 'Marriage and children' }, { id: 'missed', text: 'What I missed or skipped' }] },
];

/** The first five, and then the order for one a day. Areas take turns so that no week is all about one thing. */
export const STARTERS = ['wake', 'wednesday', 'enough', 'kind', 'badday'];
export const ORDER = [...STARTERS, 'off', 'house', 'now', 'earn', 'tone', 'soothe', 'never', 'place', 'want', 'known', 'push', 'day', 'loved', 'fake', 'first', 'proud', 'luxury', 'date', 'tight', 'hear', 'feel', 'draw', 'argue'];

/** Words that belong to each off-limits topic. Used to choose around them everywhere Posy or ALTERA picks for you. */
export const LIMITS: Record<string, RegExp> = {
  body: /\b(weight|weigh|your body|bod(y|ies) (feels?|looks?|that)|diet|calories?|waist|slim(mer)?|thin(ner)?|gym|workout|abs)\b/i,
  past: /\b(ex|exes|heartbreak|broke up|break ?up|(old|last|past|previous) (relationship|love)|settled? for|used to (accept|beg|chase|wait|decode|read so much)|didn.t scare the right person)\b/i,
  family: /\b(famil(y|ies)|mom|mum|mama|mother|dad|father|papa|parents?|sisters?|brothers?|siblings?|lola|lolo|cousins?|aunts?|uncles?|titas?|titos?|nieces?|nephews?|grand(mother|father|ma|pa))('s)?\b/i,
  debt: /\b(debts?|owed?|owing|overdue|loans?|broke|overdraft|bills?|credit card|last payment|utang)\b/i,
  kids: /\b(marry|married|marriage|wedding|husband|wife|fianc(é|e)e?|engagement|engaged to|bab(y|ies)|kids?|child|children|childhood|little ones|pregnan\w+|toddler|bridesmaid)\b/i,
};
/** The same idea for compliments that don't land. */
export const FAKE: Record<string, RegExp> = {
  looks: /\b(pretty|beautiful|gorgeous|outfit|reflection|scent|style|attractive|glow|look(s|ing)? (so )?(good|rested|expensive))\b/i,
  work: /\b(hard work|work so hard|discipline|follow through|budget)\b/i,
  compare: /\b(than (they|them|other|others|everyone|everybody|most|the textbook)|everyone else|everybody else|most people|rare|(what|who) nobody else)\b/i,
  over: /\b(the best (thing|decision)|highest|effortless|impossible|every single|nobody can|whole (face|family|room)|talent|enters a room)\b/i,
  strong: /\b(strong|strength|brave|braver|bravest|courage|resilient|tough)\b/i,
};
