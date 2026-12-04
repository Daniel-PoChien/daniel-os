export const copy = {
  en: {
    course:'UC DAVIS / FALL 2026', eyebrow:'Machine learning review',
    tagline:'One question at a time. Read the explanation before moving on.',
    practice:'Practice', progress:'Overall practice progress', syllabus:'Course units',
    all:'Full course', midterm:'Midterm practice', missed:'Retry missed questions',
    calendar:'11/10 Midterm · 11/26 Thanksgiving break',
    overall:(done, total) => `Practiced ${done} / ${total}`,
    units:count => `${count} units`,
    noMisses:'No missed questions yet', finished:'Practice complete',
    summary:(done, missed) => `${done} practiced · ${missed} to review`,
    exam:number => `Midterm Q${number}`,
    right:'Correct', skipped:'Added to missed questions', wrong:'Review this concept',
    solution:answer => `Correct answer: ${answer}`,
    finish:'Finish practice', next:'Next question', skip:'Not sure? Show explanation',
    review:'Concept recap and slides', slides:'Lecture PDF', page:number => `page ${number}`,
    dates:value => value.replaceAll('、', ', ')
  },
  'zh-Hant': {
    course:'UC DAVIS / FALL 2026', eyebrow:'機器學習複習',
    tagline:'一次練一題。看完解析，再繼續。',
    practice:'練習', progress:'整體練習進度', syllabus:'課程單元',
    all:'全課練習', midterm:'期中考練習', missed:'重練錯題',
    calendar:'11/10 期中考 · 11/26 感恩節停課',
    overall:(done, total) => `已練習 ${done} / ${total}`,
    units:count => `${count} 個單元`,
    noMisses:'目前沒有錯題', finished:'這輪練習完成',
    summary:(done, missed) => `已練習 ${done} 題，${missed} 題待複習。`,
    exam:number => `期中考第 ${number} 題`,
    right:'答對了', skipped:'這題已加入錯題', wrong:'再看一下這個觀念',
    solution:answer => `正確答案是 ${answer}。`,
    finish:'完成本輪', next:'下一題', skip:'我不確定，顯示解析',
    review:'觀念速覽與講義', slides:'講義 PDF', page:number => `第 ${number} 頁`,
    dates:value => value
  }
};
