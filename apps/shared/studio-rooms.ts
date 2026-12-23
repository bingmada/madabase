export const rooms = [
  {
    id: "network",
    title: "Home network",
    short: "Network",
    place: "Living room",
    x: 40.15,
    y: 55.6,
    url: "https://network.madabase.com/",
  },
  {
    id: "smarthome",
    title: "Smart home",
    short: "Smart home",
    place: "Kitchen",
    x: 65.2,
    y: 51,
    url: "https://smarthome.madabase.com/",
  },
  {
    id: "homeoffice",
    title: "Home office",
    short: "Office",
    place: "Study",
    x: 29.4,
    y: 34,
    url: "https://homeoffice.madabase.com/",
  },
  {
    id: "baby",
    title: "Baby gear",
    short: "Baby",
    place: "Nursery",
    x: 71,
    y: 35.3,
    url: "https://baby.madabase.com/",
  },
  {
    id: "pet",
    title: "Pet care",
    short: "Pets",
    place: "Terrace",
    x: 86.6,
    y: 64.3,
    url: "https://pets.madabase.com/",
  },
] as const;
export type Room = (typeof rooms)[number]["id"];
export const mainUrl = "https://madabase.com";
export const decoPath = "/guides/deco-be63-ethernet-backhaul-setup";
export const tapoPath = "/guides/tapo-p125m-vs-p110m";
