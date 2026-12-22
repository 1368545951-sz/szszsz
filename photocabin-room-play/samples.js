(function(r){
const samples=[
  {"id":"moment-25","src":"assets/life/moment-25.webp","title":"A graduation selfie","kind":"Photo","time":"18:16","context":"A green graduation gown and a yellow tassel.","effect":"","day":0,"replaces":"portrait"},
  {"id":"parcel","src":"assets/pickup.svg","title":"Parcel pickup code","kind":"Screenshot","time":"09:41","context":"A code saved to collect a parcel. Is the task finished?","effect":"","day":0},
  {"id":"coffee","src":"assets/p28.jpg","title":"Coffee before work","kind":"Photo","time":"08:35","context":"An ordinary moment at the start of the day.","effect":"","day":0},
  {"id":"parking","src":"assets/parking.svg","title":"Where you parked","kind":"Screenshot","time":"10:12","context":"A parking location saved earlier today.","effect":"","day":0},
  {"id":"moment-20","src":"assets/life/moment-20.webp","title":"Flowers above the shop door","kind":"Photo","time":"18:42","context":"Flowers above a shop entrance caught your eye.","effect":"","day":0,"replaces":"paris"},
  {"id":"moment-16","src":"assets/life/moment-16.webp","title":"Notes from a design talk","kind":"Temporary photo","time":"13:24","context":"A slide you photographed during a design talk.","effect":"","day":0,"replaces":"notes"},
  {"id":"receipt","src":"assets/receipt.svg","title":"Lunch receipt","kind":"Screenshot","time":"12:58","context":"A sample receipt. It might still be needed for expenses.","effect":"","day":0},
  {"id":"moment-42","src":"assets/life/moment-42.webp","title":"Waves below the cliffs","kind":"Photo","time":"19:10","context":"A stop on the cliffs above the sea.","effect":"","day":0,"replaces":"beach"},
  {"id":"wifi","src":"assets/wifi.svg","title":"Guest Wi-Fi instructions","kind":"Screenshot","time":"14:20","context":"Instructions saved for a temporary visit.","effect":"","day":0},
  {"id":"moment-14","src":"assets/life/moment-14.webp","title":"Three friends in one selfie","kind":"Photo","time":"17:03","context":"Three friends squeezed into the frame.","effect":"","day":0,"replaces":"softportrait"},
  {"id":"moment-13","src":"assets/life/moment-13.webp","title":"A trick of scale","kind":"Photo","time":"15:10","context":"A room where one person looks twice as tall.","effect":"","day":0,"replaces":"workspace"},
  {"id":"ticket","src":"assets/ticket.svg","title":"A concert ticket","kind":"Screenshot","time":"19:45","context":"A ticket may be useful, or it may be a memory.","effect":"","day":0},
  {"id":"moment-28","src":"assets/life/moment-28.webp","title":"Pink light on a distant peak","kind":"Photo","time":"07:10","context":"A peak appeared between the clouds.","effect":"","day":1,"replaces":"mountain"},
  {"id":"order","src":"assets/order.svg","title":"A takeaway order","kind":"Screenshot","time":"12:30","context":"A sample order confirmation saved for pickup.","effect":"","day":1},
  {"id":"meal","src":"assets/p88.jpg","title":"A meal with friends","kind":"Photo","time":"13:00","context":"A photo from a shared table.","effect":"","day":1},
  {"id":"checklist","src":"assets/checklist.svg","title":"Photo shoot checklist","kind":"Screenshot","time":"08:50","context":"A checklist saved for a one-day shoot.","effect":"","day":1},
  {"id":"moment-59","src":"assets/life/moment-59.webp","title":"Looking into the forest","kind":"Photo","time":"17:35","context":"Looking up through a canopy of trees.","effect":"","day":1,"replaces":"forest"},
  {"id":"map","src":"assets/map.svg","title":"A route to the studio","kind":"Screenshot","time":"09:03","context":"A route saved before travelling to a studio.","effect":"","day":1},
  {"id":"moment-57","src":"assets/life/moment-57.webp","title":"A cycling selfie for two","kind":"Photo","time":"16:50","context":"A selfie during a bike ride.","effect":"","day":1,"replaces":"friend"},
  {"id":"pizza","src":"assets/p89.jpg","title":"Dinner on the table","kind":"Photo","time":"19:14","context":"A picture from dinner.","effect":"","day":1},
  {"id":"drink","src":"assets/p90.jpg","title":"A quick evening photo","kind":"Soft focus","time":"20:10","context":"A slightly blurred sample. Look closely before deciding.","effect":"soft","day":1},
  {"id":"moment-44","src":"assets/life/moment-44.webp","title":"Rice and reeds in the sun","kind":"Photo","time":"15:42","context":"The rice is turning yellow.","effect":"","day":1,"replaces":"field"},
  {"id":"moment-36","src":"assets/life/moment-36.webp","title":"A birthday selfie","kind":"Photo","time":"18:30","context":"A birthday selfie in front of the balloons.","effect":"","day":1,"replaces":"celebrate"},
  {"id":"moment-58","src":"assets/life/moment-58.webp","title":"One pink lotus","kind":"Photo","time":"18:55","context":"One pink flower among dark leaves.","effect":"","day":1,"replaces":"flowers"}
];
// Previously saved entries retain their original photo and caption.
samples.legacy={
  "portrait": {
    "id": "portrait",
    "src": "assets/p24.jpg",
    "title": "A smile worth keeping",
    "kind": "Photo",
    "time": "18:16",
    "context": "A portrait from your walk.",
    "effect": "",
    "day": 0
  },
  "paris": {
    "id": "paris",
    "src": "assets/p4.jpg",
    "title": "The city in the evening",
    "kind": "Photo",
    "time": "18:42",
    "context": "A view you stopped to photograph.",
    "effect": "",
    "day": 0
  },
  "notes": {
    "id": "notes",
    "src": "assets/p31.jpg",
    "title": "Notes on a desk",
    "kind": "Temporary photo",
    "time": "13:24",
    "context": "A page photographed for reference. You decide if it still matters.",
    "effect": "",
    "day": 0
  },
  "beach": {
    "id": "beach",
    "src": "assets/p3.jpg",
    "title": "A quiet coastline",
    "kind": "Photo",
    "time": "19:10",
    "context": "A landscape from a day outside.",
    "effect": "",
    "day": 0
  },
  "softportrait": {
    "id": "softportrait",
    "src": "assets/p19.jpg",
    "title": "A soft-focus portrait",
    "kind": "Soft focus",
    "time": "17:03",
    "context": "Blur does not necessarily mean this photo has no value.",
    "effect": "soft",
    "day": 0
  },
  "workspace": {
    "id": "workspace",
    "src": "assets/p30.jpg",
    "title": "A workspace reference",
    "kind": "Photo",
    "time": "15:10",
    "context": "A room that caught your attention.",
    "effect": "",
    "day": 0
  },
  "mountain": {
    "id": "mountain",
    "src": "assets/p0.jpg",
    "title": "A mountain under the stars",
    "kind": "Photo",
    "time": "07:10",
    "context": "A view from your photo collection.",
    "effect": "",
    "day": 1
  },
  "forest": {
    "id": "forest",
    "src": "assets/p11.jpg",
    "title": "A path through the forest",
    "kind": "Photo",
    "time": "17:35",
    "context": "The light on the path caught your attention.",
    "effect": "",
    "day": 1
  },
  "friend": {
    "id": "friend",
    "src": "assets/p21.jpg",
    "title": "A portrait in gentle light",
    "kind": "Photo",
    "time": "16:50",
    "context": "A person, a face, a moment.",
    "effect": "",
    "day": 1
  },
  "field": {
    "id": "field",
    "src": "assets/p34.jpg",
    "title": "A green afternoon",
    "kind": "Photo",
    "time": "15:42",
    "context": "A small landscape from the day.",
    "effect": "",
    "day": 1
  },
  "celebrate": {
    "id": "celebrate",
    "src": "assets/p92.jpg",
    "title": "A small celebration",
    "kind": "Photo",
    "time": "18:30",
    "context": "A colourful moment from your collection.",
    "effect": "",
    "day": 1
  },
  "flowers": {
    "id": "flowers",
    "src": "assets/p105.jpg",
    "title": "Flowers on the way home",
    "kind": "Photo",
    "time": "18:55",
    "context": "Something you wanted to remember.",
    "effect": "",
    "day": 1
  }
};
if(typeof module!=="undefined")module.exports=samples;
r.PhotoSamples=samples;
})(typeof window==="undefined"?globalThis:window);
