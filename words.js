// English | simplified Hanzi | tone-marked pinyin | image | optional conflict groups.
// A dash marks a word intended for Hanzi–pinyin boards only.
const lists = {
  Nursery: {
    animals: `
cat|猫|māo|@cat
dog|狗|gǒu|🐶
rabbit|兔|tù|🐰
pig|猪|zhū|🐷
cow|牛|niú|🐮
sheep|羊|yáng|🐑
horse|马|mǎ|🐴
duck|鸭|yā|🦆
chicken|鸡|jī|🐔
fish|鱼|yú|🐟
bird|鸟|niǎo|🐦|birds
mouse|鼠|shǔ|🐭
monkey|猴|hóu|🐵
tiger|虎|hǔ|🐯
elephant|大象|dàxiàng|🐘
panda|熊猫|xióngmāo|🐼
`,
    fruit: `
apple|苹果|píngguǒ|🍎
pear|梨|lí|🍐
banana|香蕉|xiāngjiāo|🍌
grapes|葡萄|pútao|🍇
watermelon|西瓜|xīguā|🍉
orange|橙子|chéngzi|🍊|orange
peach|桃|táo|🍑
`,
    vegetables: `
peas|豌豆|wāndòu|@peas
corn|玉米|yùmǐ|🌽
`,
    family: `
older sister|姐姐|jiějie|@older-sister|sisters
younger sister|妹妹|mèimei|@younger-sister|sisters
older brother|哥哥|gēge|@older-brother|brothers
younger brother|弟弟|dìdi|@younger-brother|brothers
girl|女孩|nǚhái|👧|sisters
boy|男孩|nánhái|👦|brothers
dad|爸爸|bàba|-
mom|妈妈|māma|-
`,
    objects: `
ball|球|qiú|⚽|sports-balls
umbrella|伞|sǎn|@umbrella
book|书|shū|📕|books
pencil|铅笔|qiānbǐ|✏️
bag|包|bāo|🎒|bags
hat|帽子|màozi|🧢
sock|袜子|wàzi|🧦
shoe|鞋|xié|👟
door|门|mén|🚪
bed|床|chuáng|🛏️
chair|椅子|yǐzi|🪑
cup|杯子|bēizi|@cup
spoon|勺子|sháozi|🥄
key|钥匙|yàoshi|🔑
bell|铃|líng|🔔
`,
    nature: `
flower|花|huā|🌸|flowers
tree|树|shù|🌳|trees
moon|月亮|yuèliang|🌙
sun|太阳|tàiyáng|☀️
cloud|云|yún|☁️
fire|火|huǒ|🔥
mountain|山|shān|⛰️
`,
    shapes: `
circle|圆|yuán|=circle
triangle|三角|sānjiǎo|=triangle
square|方形|fāngxíng|=square
`,
    colours: `
red|红色|hóngsè|#ed5249
blue|蓝色|lánsè|#397dde
yellow|黄色|huángsè|#ffda45
green|绿色|lǜsè|#37a15d
`,
    adjectives: `
big|大|dà|@big|comparison
small|小|xiǎo|@small|comparison
`,
  },
  Kindergarten: {
    animals: `
lion|狮子|shīzi|🦁
koala|考拉|kǎolā|🐨
zebra|斑马|bānmǎ|🦓
bear|熊|xióng|🐻
fox|狐狸|húli|🦊
frog|青蛙|qīngwā|🐸
turtle|乌龟|wūguī|🐢
crab|螃蟹|pángxiè|🦀
shrimp|虾|xiā|🦐
butterfly|蝴蝶|húdié|🦋
bee|蜜蜂|mìfēng|🐝
ant|蚂蚁|mǎyǐ|🐜
snail|蜗牛|wōniú|🐌
snake|蛇|shé|🐍
penguin|企鹅|qǐ'é|🐧|birds
bat|蝙蝠|biānfú|🦇
`,
    fruit: `
strawberry|草莓|cǎoméi|🍓
pineapple|菠萝|bōluó|🍍
lemon|柠檬|níngméng|🍋
cherry|樱桃|yīngtáo|🍒
mango|芒果|mángguǒ|🥭
coconut|椰子|yēzi|🥥
`,
    vegetables: `
tomato|番茄|fānqié|🍅
potato|土豆|tǔdòu|🥔
eggplant|茄子|qiézi|🍆
bok choy|白菜|báicài|🥬
mushroom|蘑菇|mógu|🍄
onion|洋葱|yángcōng|🧅
`,
    household: `
window|窗|chuāng|🪟
clock|钟|zhōng|🕒
mirror|镜子|jìngzi|🪞
scissors|剪刀|jiǎndāo|✂️
soap|肥皂|féizào|🧼
towel|毛巾|máojīn|@towel
basket|篮子|lánzi|🧺
broom|扫帚|sàozhou|🧹
toothbrush|牙刷|yáshuā|🪥
fork|叉|chā|🍴
chopsticks|筷子|kuàizi|🥢
lamp|台灯|táidēng|@lamp
shirt|衬衫|chènshān|👔
pants|裤子|kùzi|👖
skirt|裙子|qúnzi|@skirt
glasses|眼镜|yǎnjìng|👓
gloves|手套|shǒutào|🧤
scarf|围巾|wéijīn|🧣
`,
    transport: `
car|汽车|qìchē|🚗
bus|巴士|bāshì|🚌
train|火车|huǒchē|🚂
airplane|飞机|fēijī|✈️
boat|船|chuán|⛵
bicycle|单车|dānchē|🚲
`,
    food: `
egg|蛋|dàn|🥚
rice|米饭|mǐfàn|🍚
bread|面包|miànbāo|🍞
cake|蛋糕|dàngāo|🎂
milk|牛奶|niúnǎi|🥛|milk-glass
cheese|奶酪|nǎilào|🧀
`,
    shapes: `
oval|椭圆|tuǒyuán|=oval
rectangle|矩形|jǔxíng|=rectangle
star shape|星形|xīngxíng|=star
`,
    colours: `
purple|紫色|zǐsè|#824ac7
white|白色|báisè|#ffffff
black|黑色|hēisè|#222126
`,
  },
  Primary: {
    animals: `
whale|鲸|jīng|🐋|marine-mammals
dolphin|海豚|hǎitún|🐬|marine-mammals
octopus|章鱼|zhāngyú|🐙
shark|鲨鱼|shāyú|🦈
hedgehog|刺猬|cìwei|🦔
squirrel|松鼠|sōngshǔ|🐿️
deer|鹿|lù|🦌
rhino|犀牛|xīniú|🦏
hippo|河马|hémǎ|🦛
camel|骆驼|luòtuo|🐫
crocodile|鳄鱼|èyú|🐊
parrot|鹦鹉|yīngwǔ|🦜|birds
peacock|孔雀|kǒngquè|🦚|birds
`,
    fruit: `
lychee|荔枝|lìzhī|@lychee
blueberries|蓝莓|lánméi|🫐
melon|甜瓜|tiánguā|🍈
durian|榴莲|liúlián|@durian
`,
    vegetables: `
cucumber|黄瓜|huángguā|🥒
chili|辣椒|làjiāo|🌶️
garlic|大蒜|dàsuàn|🧄
pumpkin|南瓜|nánguā|@pumpkin
ginger|姜|jiāng|@ginger
`,
    objects: `
anchor|锚|máo|⚓
compass|罗盘|luópán|🧭
camera|相机|xiàngjī|📷
phone|手机|shǒujī|📱
magnet|磁铁|cítiě|🧲
drum|鼓|gǔ|🥁
guitar|吉他|jítā|🎸
flute|笛子|dízi|@flute
kite|风筝|fēngzheng|🪁
bottle|瓶子|píngzi|@bottle
bucket|水桶|shuǐtǒng|🪣
hammer|锤子|chuízi|🔨
axe|斧头|fǔtóu|🪓
saw|锯子|jùzi|🪚
envelope|信封|xìnfēng|✉️
ladder|梯子|tīzi|🪜
hook|钩子|gōuzi|🪝
padlock|锁|suǒ|🔒
flashlight|手电|shǒudiàn|🔦
battery|电池|diànchí|🔋
fishing rod|鱼竿|yúgān|🎣
lantern|灯笼|dēnglong|🏮
`,
    nature: `
rainbow|彩虹|cǎihóng|🌈
pine tree|松树|sōngshù|🌲|trees
snowflake|雪花|xuěhuā|❄️
shell|贝壳|bèiké|🐚
bamboo|竹|zhú|🎍
lightning|闪电|shǎndiàn|⚡
leaf|叶子|yèzi|🍃
`,
    colours: `
pink|粉色|fěnsè|#f19abb
brown|棕色|zōngsè|#945f3e
gray|灰色|huīsè|#8e949f
navy|藏青|zàngqīng|#202a59
orange color|橙色|chéngsè|#fb9233|orange
beige|米色|mǐsè|#e0c796
`,
    shapes: `
diamond shape|菱形|língxíng|=diamond
`,
    text: `
female|女|nǚ|-
wife|妻子|qīzi|-
to be|是|shì|-
matter|事|shì|-
yesterday|昨天|zuótiān|-
tomorrow|明天|míngtiān|-
`,
  },
};

export const words = Object.entries(lists).flatMap(([level, categories]) =>
  Object.entries(categories).flatMap(([category, entries]) => entries.trim().split('\n').map((row) => {
    const [en, zh, py, image, groups = ''] = row.split('|');
    const id = en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      id, en, zh, py, level, category,
      ageBand: { Nursery: '3–4', Kindergarten: '5–6', Primary: '7–9' }[level],
      image: image === '-' ? null : image,
      conflicts: groups ? groups.split(',') : [],
      audio: { en: './audio/en/' + id + '.mp3', zh: './audio/zh/' + id + '.mp3' },
    };
  })));
