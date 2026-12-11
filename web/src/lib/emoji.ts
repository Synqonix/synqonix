/** A compact emoji set for the picker: the character, search words and a group. Plain text, so nothing special is stored. */
export interface EmojiEntry { e: string; k: string; g: string }

const g = (group: string, items: string): EmojiEntry[] =>
  items.trim().split("\n").map((line) => { const [e, ...k] = line.trim().split(" "); return { e, k: k.join(" "), g: group }; });

export const EMOJI: EmojiEntry[] = [
  ...g("Smileys", `
😀 grin happy
😃 smile happy
😄 smile laugh
😁 beam grin
😆 laugh squint
😅 sweat smile relief
😂 joy laugh tears lol
🤣 rofl laugh floor
🙂 slight smile
😉 wink
😊 blush smile happy
😇 angel innocent halo
🥰 love hearts adore
😍 heart eyes love
🤩 star struck wow
😘 kiss
😋 yum tasty
😛 tongue
😜 wink tongue silly
🤪 zany crazy
🤗 hug
🤭 oops giggle
🤔 think hmm
🤨 skeptical eyebrow
😐 neutral
😑 expressionless
😶 silent
🙄 eye roll
😏 smirk
😒 unamused
😬 grimace awkward
😌 relieved calm
😔 sad pensive
😴 sleep tired
🤒 sick
🤕 hurt
🤢 nauseous
🥵 hot
🥶 cold
😵 dizzy
🤯 mind blown
🥳 party celebrate
😎 cool sunglasses
🤓 nerd
😕 confused
😟 worried
🙁 frown
😮 surprised
😲 astonished
😳 flushed embarrassed
🥺 pleading
😢 cry sad
😭 sob cry
😱 scream shock
😖 confounded
😞 disappointed
😓 sweat
😩 weary
😫 tired
😤 triumph huff
😡 angry mad
🤬 swearing
😈 devil
💀 skull dead
💩 poop
🤡 clown
👻 ghost
🤖 robot bot
`),
  ...g("People", `
👍 thumbs up yes approve ok
👎 thumbs down no
👌 ok perfect
✌️ peace victory
🤞 fingers crossed luck
🤟 love you
🤘 rock
👏 clap applause
🙌 raised hands celebrate
👐 open hands
🤝 handshake deal
🙏 pray thanks please
✍️ write
💪 strong muscle
👀 eyes look
🧠 brain
👋 wave hello bye
🤚 hand stop
🖐️ hand
✋ high five stop
👉 point right
👈 point left
👆 point up
👇 point down
☝️ one up
🫡 salute
🫶 heart hands
🙋 raise hand
🤷 shrug
🤦 facepalm
🙇 bow
👨‍💻 developer coder man
👩‍💻 developer coder woman
🧑‍💻 developer coder
`),
  ...g("Nature", `
🐶 dog
🐱 cat
🐭 mouse
🐹 hamster
🐰 rabbit
🦊 fox
🐻 bear
🐼 panda
🐨 koala
🐯 tiger
🦁 lion
🐮 cow
🐷 pig
🐸 frog
🐵 monkey
🙈 see no evil
🐔 chicken
🐧 penguin
🐦 bird
🦄 unicorn
🐝 bee
🐛 bug caterpillar
🦋 butterfly
🐌 snail slow
🐞 ladybug bug
🐢 turtle
🐍 snake
🐙 octopus
🐬 dolphin
🐳 whale
🦈 shark
🌵 cactus
🌲 tree pine
🌳 tree
🌴 palm
🌱 seedling grow
🍀 clover luck
🌸 blossom flower
🌹 rose
🌻 sunflower
🌈 rainbow
☀️ sun
🌙 moon
⭐ star
🌟 glowing star
⚡ lightning zap
🔥 fire hot lit
💧 drop water
🌊 wave ocean
❄️ snow
`),
  ...g("Food", `
🍎 apple
🍌 banana
🍇 grapes
🍓 strawberry
🍉 watermelon
🍑 peach
🥑 avocado
🍅 tomato
🌶️ pepper hot
🥕 carrot
🌽 corn
🍞 bread
🧀 cheese
🍳 egg cooking
🥞 pancakes
🍔 burger
🍟 fries
🍕 pizza
🌭 hot dog
🌮 taco
🌯 burrito
🍝 pasta
🍜 noodles ramen
🍣 sushi
🍪 cookie
🍩 donut
🍰 cake
🎂 birthday cake
🍫 chocolate
🍿 popcorn
☕ coffee
🍵 tea
🍺 beer
🍻 cheers beers
🍷 wine
🥂 toast champagne
🥤 drink soda
🧋 bubble tea
`),
  ...g("Activities", `
⚽ soccer football
🏀 basketball
🏈 american football
⚾ baseball
🎾 tennis
🏐 volleyball
🏆 trophy win
🥇 gold first medal
🎯 target bullseye goal
🎮 game controller
🎲 dice
🎵 music note
🎶 notes music
🎧 headphones
🎤 microphone
🎬 clapper movie
🎨 art palette
🎉 party popper celebrate tada
🎊 confetti
🎁 gift present
🎈 balloon
🚀 rocket launch ship
✈️ airplane flight
🚗 car
🚲 bike
🏠 house home
🏢 office building
🌍 earth world
🏖️ beach
🏔️ mountain
`),
  ...g("Objects", `
💻 laptop computer
⌨️ keyboard
🖥️ desktop
📱 phone
🔋 battery
💡 idea light bulb
🔦 flashlight
🔧 wrench tool fix
🔨 hammer build
🛠️ tools
⚙️ gear settings
🔩 bolt
🔒 lock secure
🔓 unlock
🔑 key
📌 pin
📎 paperclip attach
📝 memo note write
📋 clipboard
📅 calendar date
📆 calendar
📈 chart up growth
📉 chart down
📊 bar chart stats
📁 folder
📂 open folder
📄 page document
📚 books
📖 book
🔍 search magnifier
🔔 bell notification
📣 megaphone announce
📢 loudspeaker
✉️ envelope email
📦 package box
🗑️ trash delete
⏰ alarm clock
⏳ hourglass time
⌛ hourglass done
🧪 test tube experiment
🔬 microscope
🐛 bug
💰 money bag
💸 money fly
💳 credit card
`),
  ...g("Symbols", `
❤️ red heart love
🧡 orange heart
💛 yellow heart
💚 green heart
💙 blue heart
💜 purple heart
🖤 black heart
💔 broken heart
💕 two hearts
💯 hundred perfect
✅ check done yes
☑️ checked box
❌ cross no wrong
❎ cross mark
⚠️ warning
🚫 prohibited no
❓ question
❗ exclamation
‼️ double exclamation
➕ plus add
➖ minus
➡️ right arrow
⬅️ left arrow
⬆️ up arrow
⬇️ down arrow
🔄 refresh repeat
🔁 repeat loop
🆕 new
🆗 ok
🔴 red circle
🟠 orange circle
🟡 yellow circle
🟢 green circle
🔵 blue circle
🟣 purple circle
⚪ white circle
⚫ black circle
✨ sparkles
💥 boom collision
💫 dizzy star
💤 zzz sleep
💬 speech bubble comment
💭 thought bubble
🏁 finish flag
🚩 flag
`),
];

export const EMOJI_GROUPS = [...new Set(EMOJI.map((x) => x.g))];

/** Entries whose name words start with (or contain) the query, best matches first. */
export function searchEmoji(query: string): EmojiEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return EMOJI;
  const starts: EmojiEntry[] = [], contains: EmojiEntry[] = [];
  for (const x of EMOJI) {
    const words = x.k.split(" ");
    if (words.some((w) => w.startsWith(q))) starts.push(x);
    else if (x.k.includes(q)) contains.push(x);
  }
  return [...starts, ...contains];
}
