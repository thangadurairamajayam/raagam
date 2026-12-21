// Tamil selections from Blogswara's original releases. Audio is stored unchanged.
const recordings = [
  {
    file: "03_Sendhaamarai", volume: 1, duration: 302, size: 9674752,
    title: "Sendhaamarai", tamilTitle: "செந்தாமரை", artist: "Mux Narasimhan, Meera Manohar",
    lyricsBy: "Udhaya Kulandaivelu", musicBy: "Murali Venkatraman",
    credit: "Orchestration by Murali Venkatraman. Mixing by Mux Narasimhan.",
  },
  {
    file: "04_Alaikadal", volume: 1, duration: 369, size: 11814784,
    title: "Alaikadal", tamilTitle: "அலைகடல்", artist: "Murali Venkatraman",
    lyricsBy: "Udhaya Kulandaivelu", musicBy: "Ganesh D",
    credit: "Orchestration by Ganesh D. Mixing by Mux Narasimhan.",
  },
  {
    file: "06_UnaiParthadhal", volume: 1, duration: 243, size: 4861952,
    title: "Unai Paarthadhaal", tamilTitle: "உனைப் பார்த்ததால்", artist: "Baranidaran K",
    lyricsBy: "Narayanan Venkitu", musicBy: "Narayanan Venkitu", credit: "Orchestration by Encore.",
  },
  {
    file: "06_Thoduvanam", volume: 2, duration: 268, size: 4290224,
    title: "Thoduvaanam", tamilTitle: "தொடுவானம்", artist: "Mux Narasimhan, Anitha, Meera Manohar",
    lyricsBy: "Arul Veerappan", musicBy: "Mux Narasimhan", credit: "Orchestration by Mux Narasimhan.",
  },
  {
    file: "01_Romeo", volume: 3, duration: 221, size: 7066506,
    title: "Romeo", tamilTitle: "ரோமியோ", artist: "Mux Narasimhan, Ranjini Vijay",
    lyricsBy: "Arul Veerappan", musicBy: "Krishnamurthy Kalvai",
    credit: "Orchestration by Krishnamurthy Kalvai. Mixing lead Mux Narasimhan.",
  },
  {
    file: "08_Yaaradhu", volume: 3, duration: 276, size: 8847788,
    title: "Yaaradhu", tamilTitle: "யாரது", artist: "Mux Narasimhan, Kavitha Nagarajan",
    lyricsBy: "Arul Veerappan", musicBy: "Mux Narasimhan",
    credit: "Orchestration by Mux Narasimhan with support from Krishnamurthy Kalvai. Tabla by Satyan Vaidyanathan.",
  },
  {
    file: "04_azhaithathu", volume: 5, duration: 362, size: 2896704,
    title: "Azhaithathu Yaaro", tamilTitle: "அழைத்தது யாரோ", artist: "Joseph Thomas, Sindhuja Bhakthavatsalam",
    lyricsBy: "Vijay S", musicBy: "Vijay S", credit: "Orchestration and mixing by Vijay N.",
  },
  {
    file: "08_aadumTheeyo", volume: 5, duration: 232, size: 1852680,
    title: "Aadum Theeyo", tamilTitle: "ஆடும் தீயோ", artist: "Mux Narasimhan",
    lyricsBy: "Mani Ram", musicBy: "Mux Narasimhan", credit: "Audio engineering by R. Bala.",
  },
  {
    file: "10_achamIllai", volume: 5, duration: 226, size: 1808730,
    title: "Acham Illai", tamilTitle: "அச்சமில்லை", artist: "Mrinalini D.S., Ramprasad Sundar",
    lyricsBy: "Dharmesh, Ramprasad Sundar", musicBy: "Mrinalini D.S., Santosh Murali, Ramprasad Sundar",
    credit: "Flute by Santosh Murali. Programming by Ramprasad Sundar.",
  },
  {
    file: "12_poothaadum", volume: 5, duration: 339, size: 2713664,
    title: "Poothaadum Poongaavanam", tamilTitle: "பூத்தாடும் பூங்காவனம்", artist: "Vijay S, Meera Manohar",
    lyricsBy: "Vijay S", musicBy: "Vijay S", credit: "Orchestration and mixing by Nishanth Mani.",
  },
  {
    file: "04_Vizhiyoram", volume: 6, duration: 314, size: 2514946,
    title: "Vizhiyoram Kanneer", tamilTitle: "விழியோரம் கண்ணீர்", artist: "Shuba Sriram",
    lyricsBy: "Raghu", musicBy: "Mux Narasimhan",
  },
  {
    file: "07_Kannukkunava", volume: 6, duration: 384, size: 15366355,
    title: "Kannukkunava", tamilTitle: "கண்ணுக்குணவா", artist: "Dr. M.S. Nandagopal, Meera Manohar",
    lyricsBy: "Dr. M.S. Nandagopal", musicBy: "Dr. M.S. Nandagopal",
  },
  {
    file: "08_YezhundhuVaada", volume: 6, duration: 263, size: 2105973,
    title: "Yezhundhu Vaada", tamilTitle: "எழுந்து வாடா", artist: "Ameen",
    lyricsBy: "Ameen", musicBy: "Ameen", credit: "Guitars by Joshua Satya.",
  },
  {
    file: "13_Malaiyin", volume: 6, duration: 423, size: 3388272,
    title: "Malaiyin Mugadugal", tamilTitle: "மலையின் முகடுகள்", artist: "Raghuram Tangirala",
    lyricsBy: "Udhaya Kulandaivelu", musicBy: "Raghuram Tangirala",
    credit: "Orchestration and mixing by Krishna Tangirala.",
  },
];

export const BLOGSWARA_TRACKS = recordings.map(({ file, volume, ...recording }) => {
  const key = file.toLowerCase().replace("_", "-");
  const fileName = `${key}.mp3`;
  return {
    ...recording,
    id: `tamil-indie:blogswara-v${volume}:${key}`, album: `Blogswara Vol. ${volume}`, volume,
    track: Number(file.slice(0, 2)), genre: "Tamil independent", language: "ta",
    source: "archive", provider: "blogswara", fileName, audioType: "audio/mpeg",
    src: `./music/blogswara/${fileName}`,
    pageUrl: `http://www.blogswara.org/v${volume}/${file}.html`,
    licence: "CC BY-NC-ND 2.5 IN", licenceUrl: "https://creativecommons.org/licenses/by-nc-nd/2.5/in/",
    publisher: "Blogswara", publisherUrl: "http://www.blogswara.org/albums.html",
  };
});
