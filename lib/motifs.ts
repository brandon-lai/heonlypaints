/**
 * The motif allowlist: the only way a question shows up in a painting.
 *
 * Every entry is an everyday object, animal or plant that Monet could plausibly
 * have tucked into a corner of a canvas, plus a few cheerful anachronisms
 * (a laptop on a garden bench is the joke). No people, no body parts, no
 * weapons, no brands, no characters, nothing that carries writing.
 *
 * Format: `name: keyword keyword …`. Keywords are lowercase word stems that, when
 * they appear in a question, point at that motif. The name's own words count
 * too. The interpreter LLM may also choose any name here, but never anything else.
 */
const RAW = `
laptop: code coding program programming software developer javascript typescript python react useeffect css html api bug debug compile computer email inbox spreadsheet excel startup app website deploy server
desktop computer: pc monitor tech
smartphone: phone iphone android text texting message dm app notification
typewriter: write writing essay novel author draft resume
telephone: call calling ring
radio: podcast news broadcast
gramophone: music song songs playlist spotify vinyl record album
piano: practice lesson melody concert
violin: orchestra classical
cello: symphony
guitar: band rock
accordion: paris french
harp: angel
flute: wind
trumpet: jazz
drum: rhythm beat
church bell: wedding sunday
mantel clock: time deadline late schedule hour clock
pocket watch: punctual watch minute
hourglass: waiting wait patience forever
compass: direction lost career path purpose meaning
map: travel trip vacation holiday route direction
globe: world geography country countries
telescope: space star stars planet astronomy universe galaxy
microscope: science biology chemistry research lab
magnifying glass: detective search find mystery clue
lantern: idea guidance
oil lamp: study night
candle: birthday prayer calm meditate meditation
candelabra: dinner fancy
street lamp: city street
lighthouse: hope coast guide
windmill: energy power electricity
water mill: grind
stone well: wish wishes
fountain: youth
birdbath: bird
birdhouse: home house nest
birdcage: trapped stuck freedom free
wheelbarrow: work labor chore chores job
watering can: grow growth plant plants garden gardening
rake: autumn leaves
spade: dig digging
garden hoe: farm farming
wooden ladder: promotion climb climbing goal goals
bucket: list
wicker basket: shopping groceries grocery
picnic basket: picnic lunch weekend
picnic blanket: relax relaxing
parasol: summer sunny sunscreen
umbrella: rain forecast
straw hat: farmer sun
top hat: fancy formal gala
bonnet: spring easter
wool scarf: cold winter
leather gloves: glove
rubber boots: boot boots mud
pair of shoes: shoe shoes sneakers outfit fashion clothes wear
ballet slippers: dance dancing ballet
kite: fly flying
red balloon: party celebration
hot air balloon: adventure dream dreams
bicycle: bike cycling commute exercise workout gym fitness
tricycle: child children kid kids toddler baby
wooden wagon: move moving
horse carriage: ride wedding
farm cart: harvest
tram: transit
omnibus: bus
vintage motorcar: car drive driving traffic uber taxi
rowboat: row rowing
sailboat: sail sailing
canoe: paddle
steamboat: steam
ferry: crossing
raft: survival survive
wooden oars: oar
anchor: stable stability settle
fishing rod: fish fishing hobby
fishing net: catch
lobster pot: lobster
mooring buoy: buoy float
coil of rope: rope tie
garden chair: chair sit
armchair: lazy cozy
garden bench: bench rest
garden table: table meeting
rocking chair: retire retirement old age aging
hammock: nap sleep sleeping tired rest vacation
rope swing: swing play fun
sofa: couch netflix tv movie movies
four-poster bed: bed bedtime insomnia
feather pillow: pillow soft
patchwork quilt: quilt grandma grandmother
rug: carpet
lace curtain: curtain privacy
open window: window view
blue door: door opportunity opportunities
garden gate: gate entrance
picket fence: fence boundary boundaries neighbor neighbors
garden wall: wall
rose trellis: trellis
wooden arbor: arbor
gazebo: party
greenhouse: climate warming
cottage: home house mortgage rent apartment buy
red barn: barn
stable: horse
church spire: church faith god religion
stone staircase: stairs steps
balcony: romeo
chimney: smoke fire
rooftops: roof
weathervane: weather wind
mailbox: mail letter letters
envelope: invitation
postcard: postcard
leather book: book books read reading library literature
stack of books: exam exams test tests school study studying homework college university
notebook: notes journal
diary: secret secrets
ledger: tax taxes accounting accountant finance budget money bank invoice irs
quill pen: pen
inkwell: ink
pencil: draw drawing sketch
paintbrush: paint painting art artist brush
paint palette: color colors palette
easel: painter
gilt picture frame: frame center div layout design align alignment photo picture
hand mirror: mirror self beauty
glass vase: vase
vase of flowers: flower flowers bouquet anniversary
teapot: tea british
teacup: cup
coffee cup: coffee caffeine morning espresso latte
coffee pot: brew
copper kettle: kettle boil
saucepan: cook cooking recipe recipes
frying pan: fry breakfast
bread loaf: bread bake baking
baguette: france
croissant: pastry
layered cake: cake dessert
fruit tart: tart
pie: pie
cheese wheel: cheese
glass carafe: water drink thirsty hydrate
milk pitcher: milk
stoneware jug: jug
soup bowl: soup sick cold flu
fruit bowl: fruit healthy diet
porcelain plate: plate dinner
silver spoon: spoon
apple: apple
pear: pear
orange: orange vitamin
lemon: lemon sour
lemon tree: lemons
peach: peach
plum: plum
cherries: cherry
grapes: grape wine vineyard
strawberries: strawberry
banana: banana potassium
pineapple: pineapple
watermelon: melon
figs: fig
eggs: egg protein
bird's nest: nest family
honey jar: honey sweet
jam jar: jam
sugar bowl: sugar
milk churn: dairy
flour sack: flour
wooden crate: box boxes shipping package delivery
barrel: barrel
toy sailboat: toy toys
toy train: train trains
teddy bear: teddy comfort lonely
rocking horse: nostalgia childhood
spinning top: spin dizzy
glass marbles: marble
leather ball: ball soccer football sport sports game
tennis racket: tennis
croquet mallets: croquet
chess set: chess strategy plan planning decision decide choice
playing cards: card cards poker luck gamble
dice: chance random odds
jigsaw puzzle: puzzle problem problems solve solution riddle
sandcastle: beach sand
seashell: shell ocean
deck chair: deck
bathing hut: swim swimming
wooden pier: pier
jetty: dock
rainbow: rainbow pride hope
crescent moon: moon lunar
full moon: werewolf
shooting star: wish luck
comet: comet
paper boat: paper
paper airplane: airplane plane flight flights airport travel
biplane: aviation
zeppelin: airship
toy rocket: rocket nasa mars launch
clockwork gears: machine engineering mechanism gear robot robots automation
toy robot: ai artificial intelligence chatgpt gpt llm model chatbot claude anthropic openai
lightbulb: idea ideas creative creativity invent invention
horseshoe magnet: attraction attract
vintage camera: camera photography instagram selfie
music box: lullaby
phonograph: phonograph
wooden radio: radio
old television: television
spool of thread: sew sewing thread
ball of yarn: knit knitting yarn
basket of laundry: laundry clean cleaning
laundry line: wash washing
broom: sweep sweeping
toolbox: fix repair broken tool tools
paint bucket: renovate renovation
brass scales: law lawyer justice legal court fair fairness
abacus: math maths calculate calculation number numbers statistics
briefcase: business office meeting boss manager interview
suitcase: luggage pack packing
steamer trunk: travel abroad
hatbox: hat
doctor's bag: doctor medicine health hospital nurse
apothecary jars: pharmacy
first snowflake: snowflake
snowman: snow
sled: sledding
ice skates: skate skating
skis: ski skiing
fishing boat: fisher
rowing scull: race racing
pizza: pizza
bowl of noodles: noodle noodles ramen pasta spaghetti
sushi: sushi
hamburger: burger burgers fast food
ice cream: icecream gelato
lemonade pitcher: lemonade
picnic sandwich: sandwich
cat: cat cats kitty meow
kitten: kitten
sleeping dog: dog dogs pet pets
puppy: puppy adopt adoption
horse: horses
pony: pony
donkey: donkey stubborn
cow: cow cows
calf: calf
sheep: sheep count counting
lamb: lamb
goat: goat goats
pig: pig pigs
rabbit: bunny rabbit
hare: hare fast speed quick
fox: fox clever
deer: deer
squirrel: squirrel save saving savings
hedgehog: hedgehog introvert shy
badger: badger
field mouse: mouse
owl: owl wise wisdom
duck: duck ducks
ducklings: duckling
swan: swan elegant grace
goose: goose geese
heron: heron
egret: egret
stork: stork pregnant pregnancy
crane: crane
kingfisher: kingfisher
robin: robin
sparrow: sparrow
swallows: swallow
blackbird: blackbird
magpie: magpie shiny
crow: crow
pigeon: pigeon pigeons
dove: dove peace
seagull: seagull gull
pelican: pelican
parrot: parrot repeat
peacock: peacock proud vain
rooster: rooster alarm wake waking
hen: chicken chickens
chicks: chick
pheasant: pheasant
frog: frog frogs
toad: toad
turtle: turtle slow
tortoise: tortoise
snail: snail procrastinate procrastination slowly
butterfly: butterfly change transform transformation
moth: moth
dragonfly: dragonfly
honeybee: bee bees busy productivity productive
beehive: hive teamwork team
ladybird: ladybug ladybird
beetle: beetle beetles error errors exception crash glitch
cricket: cricket
grasshopper: grasshopper
fireflies: firefly
goldfish: goldfish memory forget forgot
carp: koi carp
trout: trout
salmon: salmon
crab: crab crabby grumpy
oysters: oyster
starfish: starfish
jellyfish: jellyfish
seal: seal
otter: otter
beaver: beaver
lizard: lizard
elephant: elephant remember
giraffe: giraffe tall
lion: lion brave courage
tiger: tiger
bear: bear bears
panda: panda
penguin: penguin
camel: camel desert
zebra: zebra
monkey: monkey monkeys
whale: whale whales big huge
dolphin: dolphin smart
octopus: octopus multitask multitasking
flamingo: flamingo pink
kangaroo: kangaroo australia jump
willow tree: willow grief
birch tree: birch
oak tree: oak strength strong
chestnut tree: chestnut
pine tree: pine christmas
cypress tree: cypress italy
palm tree: palm tropical
olive tree: olive
apple tree: orchard
cherry tree: blossom blossoms
plum tree: plums
fig tree: figtree
rosebush: rose roses love romance valentine valentines date dating crush girlfriend boyfriend wife husband marriage relationship
sunflowers: sunflower happy happiness
tulips: tulip netherlands
irises: iris
peonies: peony
chrysanthemums: chrysanthemum
dahlias: dahlia
daisies: daisy
lavender: lavender sleep anxiety anxious stress stressed
lilies: lily
hydrangeas: hydrangea
lilac: lilac
wisteria: wisteria
geraniums: geranium
nasturtiums: nasturtium
cornflowers: cornflower
foxgloves: foxglove
hollyhocks: hollyhock
marigolds: marigold
violets: violet
primroses: primrose
daffodils: daffodil
crocuses: crocus
snowdrops: snowdrop
camellias: camellia
magnolia: magnolia
jasmine: jasmine
clover: clover lucky
ferns: fern
ivy: ivy
moss: moss
reeds: reed
cattails: cattail
bamboo: bamboo
wheat sheaf: wheat grain
grapevine: vine
pumpkins: pumpkin halloween
cabbages: cabbage vegetable vegetables vegan vegetarian salad
artichokes: artichoke
tomato vines: tomato tomatoes
strawberry patch: patch
raspberry canes: raspberry
gourds: gourd
mushrooms: mushroom fungus
acorns: acorn
pinecones: pinecone
thistles: thistle
dandelions: dandelion
buttercups: buttercup
forget-me-nots: forget forgetting
sweet peas: pea peas
orchids: orchid
potted cactus: cactus
potted fern: houseplant houseplants
herb garden: herb herbs
basil: basil
rosemary: rosemary
mint: mint
laurel: laurel victory win winning
boxwood hedge: hedge
topiary: topiary
lotus: lotus yoga
`

export type Motif = { name: string; keywords: string[] }

export const MOTIFS: Motif[] = RAW.trim()
  .split("\n")
  .map((line) => {
    const [name, rest = ""] = line.split(":")
    const own = name.toLowerCase().split(/[\s'-]+/).filter((w) => w.length > 2)
    return { name: name.trim(), keywords: [...new Set([...own, ...rest.trim().split(/\s+/).filter(Boolean)])] }
  })
