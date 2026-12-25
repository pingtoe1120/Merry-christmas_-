// photos 的每格可用 tile、src（相片）或 video（影片）。text 是標題，note 是小註解，date 是日期。
// preview 只在有另製小影片時才填。換影片時請移除或更新原本的 preview 和 poster（封面）。
// { src: "assets/mine.jpg", text: "初雪", note: "那天的雪下得好慢。" },
// { video: "assets/mine.mp4", text: "散步", note: "還記得這段路嗎？" },
const GIFT = {
  title: "一份為你準備的聖誕驚喜",
  music: "assets/music.mp3", // 方大同〈Nothing’s Gonna Change My Love for You〉單曲循環，留空使用八音盒
  letter: [["認識你這麼久了，","卻是在這陣子","才慢慢熟絡起來"],["跟你相處起來","很舒服也很自然，","我真的很開心"],["希望接下來的日子，","也能一直陪在你身邊"],["聖誕快樂 ","鍾品婕 ","我喜歡你"]],
  // 左盒卡片沿用上面的 letter。右盒第一頁顯示照片，第二頁切成純黑。
  giftPhotos: [
    { src: "assets/gift-bracelet.jpg", text: "手鍊", note: "" },
    { blackout: true }
  ],
  // wrapBefore 指定空間不足時，從哪段文字開始換行。留空即使用一般排版。
  photos: [
    { video: "assets/memories/01.mp4", preview: "assets/memories/01-small.mp4", poster: "assets/memories/01-cover.webp", note: "第一次一起吃壽司" },
    { src: "assets/memories/02.webp", note: "第二次一起抽盲盒(為什麼第一次的照片我沒有？)", wrapBefore: "(" },
    { src: "assets/memories/03.webp", note: "你奔跑幫我買運動飲料 還挺感動", wrapBefore: "還挺感動" },
    { src: "assets/memories/04.webp", note: "第一次拍安全帽照" },
    { src: "assets/memories/05.webp", note: "你在吃泡太久的魚皮" },
    { src: "assets/memories/06.webp", note: "是誰西瓜汁買貴了 好難猜哦", wrapBefore: "好難猜哦" },
    { src: "assets/memories/07.webp", note: "第一次一起看聖誕樹" },
    { src: "assets/memories/08.webp", note: "這張蠻可愛的" },
    { src: "assets/memories/09.webp", note: "不知道第幾次吃安東尼 但是是第一次接你下班", wrapBefore: "但是是" },
    { src: "assets/memories/10.webp", note: "第一次Y2K(你好紅）", wrapBefore: "(" },
    { src: "assets/memories/11.webp", note: "捷運上亂拍(左邊的人在裝什麼可愛？！)", wrapBefore: "(" },
    { video: "assets/memories/12.mp4", preview: "assets/memories/12-small.mp4", poster: "assets/memories/12-cover.webp", note: "第一次一起看籃球比賽 找你拍照還被罵神經病😾😾", wrapBefore: "找你拍照" }
  ]
};
