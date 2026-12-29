import { addDays } from "./dates";

// Big buying moments in India. Dates for 2027 were checked on 29 Dec 2026 against
// astrosage.com (New Delhi) and officeholidays.com. Some move by a day between
// states or with the moon, so they're always shown as "around". Add 2028 before
// this list runs out; after the last date the reminder simply stops.
const FESTIVALS = [
  { date: "2027-01-14", name: "Makar Sankranti and Pongal" },
  { date: "2027-02-14", name: "Valentine's Day" },
  { date: "2027-03-10", name: "Eid al-Fitr" },
  { date: "2027-03-22", name: "Holi" },
  { date: "2027-04-07", name: "Ugadi and Gudi Padwa" },
  { date: "2027-05-09", name: "Akshaya Tritiya" },
  { date: "2027-08-17", name: "Raksha Bandhan" },
  { date: "2027-09-04", name: "Ganesh Chaturthi" },
  { date: "2027-09-12", name: "Onam" },
  { date: "2027-09-30", name: "Navratri" },
  { date: "2027-10-09", name: "Dussehra" },
  { date: "2027-10-18", name: "Karwa Chauth" },
  { date: "2027-10-27", name: "Dhanteras" },
  { date: "2027-10-29", name: "Diwali" },
  { date: "2027-12-25", name: "Christmas" },
];

const NOTICE_DAYS = 60;

export const upcomingFestivals = (today: string, count: number) => FESTIVALS.filter((f) => f.date >= today).slice(0, count);

/** The next one, if it's close enough to plan for. */
export function nextFestival(today: string) {
  return FESTIVALS.find((f) => f.date >= today && f.date <= addDays(today, NOTICE_DAYS)) ?? null;
}
