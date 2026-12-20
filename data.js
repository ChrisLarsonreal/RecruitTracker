// Lists used by the forms. Edit these to add positions, archetypes or schools.
const POSITION_GROUPS = [
  ["Quarterback", ["QB"]],
  ["Backfield", ["HB", "FB"]],
  ["Receiver", ["WR", "TE"]],
  ["Offensive line", ["LT", "LG", "C", "RG", "RT"]],
  ["Defensive line", ["LEDG", "REDG", "DT"]],
  ["Linebacker", ["SAM", "MIKE", "WILL"]],
  ["Secondary", ["CB", "FS", "SS"]],
  ["Special teams", ["K", "P"]],
  ["Athlete", ["ATH"]],
];
const OL = ["Agile", "Pass Protector", "Raw Strength", "Well-Rounded"];
const EDGE = ["Edge Setter", "Gap Specialist", "Power Rusher", "Pure Power", "Speed Rusher"];
const LB = ["Lurker", "Signal Caller", "Thumper"];
const SAF = ["Box Specialist", "Coverage Specialist", "Hybrid"];
const KICK = ["Accurate", "Power"];
const ARCHETYPES = {
  QB: ["Backfield Creator", "Dual Threat", "Pocket Passer", "Pure Runner"],
  HB: ["Backfield Threat", "Contact Seeker", "East/West Playmaker", "Elusive Bruiser", "North/South Blocker", "North/South Receiver"],
  FB: ["Blocking", "Utility"],
  WR: ["Contested Specialist", "Elusive Route Runner", "Gadget", "Gritty Possession", "Physical Route Runner", "Route Artist", "Speedster"],
  TE: ["Gritty Possession", "Physical Route Runner", "Pure Blocker", "Vertical Threat"],
  LT: OL, LG: OL, C: OL, RG: OL, RT: OL,
  LEDG: EDGE, REDG: EDGE, DT: ["Gap Specialist", "Power Rusher", "Pure Power", "Speed Rusher"],
  SAM: LB, MIKE: LB, WILL: LB,
  CB: ["Boundary", "Bump and Run", "Field", "Zone"],
  FS: SAF, SS: SAF, K: KICK, P: KICK, ATH: [],
};
const YEARS = ["Freshman", "Freshman (RS)", "Sophomore", "Sophomore (RS)", "Junior", "Junior (RS)", "Senior", "Senior (RS)"];
const STATES = {AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",DC:"Washington, D.C.",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming"};
// One square per state, laid out roughly like the US map. "--" is a gap.
const MAP_ROWS = [
  "AK -- -- -- -- -- -- -- -- -- ME",
  "-- -- -- -- -- -- -- -- -- VT NH",
  "WA ID MT ND MN WI MI -- NY MA RI",
  "OR NV WY SD IA IL IN OH PA NJ CT",
  "CA UT CO NE MO KY WV VA MD DE DC",
  "-- AZ NM KS AR TN NC SC -- -- --",
  "-- -- -- OK LA MS AL GA -- -- --",
  "HI -- -- TX -- -- -- -- FL -- --",
];
// School: [jersey color, trim color]. Close approximations of each school's colors.
const SCHOOLS = {
  "Alabama":["#9e1b32","#ffffff"],"Appalachian State":["#222222","#ffcc00"],"Arizona":["#0c234b","#ab0520"],"Arizona State":["#8c1d40","#ffc627"],"Arkansas":["#9d2235","#ffffff"],"Army":["#2c2a29","#d4bf91"],"Auburn":["#0c2340","#e87722"],"Baylor":["#154734","#ffb81c"],"Boise State":["#0033a0","#d64309"],"Boston College":["#8a100b","#b29d6c"],"BYU":["#002e5d","#ffffff"],"California":["#003262","#fdb515"],"Cincinnati":["#000000","#e00122"],"Clemson":["#f56600","#522d80"],"Colorado":["#000000","#cfb87c"],"Colorado State":["#1e4d2b","#c8c372"],"Duke":["#00539b","#ffffff"],"East Carolina":["#592a8a","#fdc82f"],"Florida":["#0021a5","#fa4616"],"Florida State":["#782f40","#ceb888"],"Fresno State":["#b1102b","#13294b"],"Georgia":["#ba0c2f","#000000"],"Georgia Tech":["#003057","#b3a369"],"Hawaii":["#024731","#ffffff"],"Houston":["#c8102e","#ffffff"],"Illinois":["#13294b","#e84a27"],"Indiana":["#990000","#ffffff"],"Iowa":["#000000","#ffcd00"],"Iowa State":["#c8102e","#f1be48"],"James Madison":["#450084","#cbb677"],"Kansas":["#0051ba","#e8000d"],"Kansas State":["#512888","#d1d1d1"],"Kentucky":["#0033a0","#ffffff"],"Louisville":["#ad0000","#000000"],"LSU":["#461d7c","#fdd023"],"Maryland":["#e03a3e","#ffd520"],"Memphis":["#003087","#898d8d"],"Miami":["#005030","#f47321"],"Michigan":["#00274c","#ffcb05"],"Michigan State":["#18453b","#ffffff"],"Minnesota":["#7a0019","#ffcc33"],"Mississippi State":["#660000","#ffffff"],"Missouri":["#000000","#f1b82d"],"Navy":["#00205b","#c5b783"],"NC State":["#cc0000","#ffffff"],"Nebraska":["#d00000","#ffffff"],"North Carolina":["#7bafd4","#13294b"],"Northern Illinois":["#ba0c2f","#000000"],"Northwestern":["#4e2a84","#ffffff"],"Notre Dame":["#0c2340","#c99700"],"Ohio State":["#bb0000","#c5c9cc"],"Oklahoma":["#841617","#fdf9d8"],"Oklahoma State":["#ff7300","#000000"],"Ole Miss":["#14213d","#ce1126"],"Oregon":["#154733","#fee123"],"Oregon State":["#000000","#dc4405"],"Penn State":["#041e42","#ffffff"],"Pittsburgh":["#003594","#ffb81c"],"Purdue":["#000000","#cfb991"],"Rutgers":["#cc0033","#ffffff"],"San Diego State":["#a6192e","#000000"],"SMU":["#0033a0","#c8102e"],"South Carolina":["#73000a","#000000"],"Stanford":["#8c1515","#ffffff"],"Syracuse":["#f76900","#000e54"],"TCU":["#4d1979","#a3a9ac"],"Tennessee":["#ff8200","#ffffff"],"Texas":["#bf5700","#ffffff"],"Texas A&M":["#500000","#ffffff"],"Texas Tech":["#000000","#cc0000"],"Tulane":["#006747","#418fde"],"UCF":["#000000","#ba9b37"],"UCLA":["#2774ae","#ffd100"],"UNLV":["#cf0a2c","#b1b3b3"],"USC":["#990000","#ffcc00"],"Utah":["#cc0000","#ffffff"],"Vanderbilt":["#000000","#cfae70"],"Virginia":["#232d4b","#f84c1e"],"Virginia Tech":["#630031","#cf4420"],"Wake Forest":["#000000","#9e7e38"],"Washington":["#4b2e83","#b7a57a"],"Washington State":["#981e32","#5e6a71"],"West Virginia":["#002855","#eaaa00"],"Wisconsin":["#c5050c","#ffffff"],
};
const STATUSES = { team: "On the team", drafted: "Drafted", graduated: "Graduated", transferred: "Transferred out", left: "Left the program" };
const AWARDS = ["Heisman Trophy", "First-team All-American", "Second-team All-American", "Freshman All-American", "First-team all-conference", "Second-team all-conference", "Conference player of the year", "Conference freshman of the year", "National champion", "National championship MVP", "Conference champion", "Bowl MVP", "Maxwell Award", "Walter Camp Award", "Davey O’Brien Award", "Doak Walker Award", "Biletnikoff Award", "John Mackey Award", "Outland Trophy", "Rimington Trophy", "Lombardi Award", "Bednarik Award", "Nagurski Trophy", "Butkus Award", "Jim Thorpe Award", "Lou Groza Award", "Ray Guy Award", "Paul Hornung Award"];
const NFL_TEAMS = ["Arizona Cardinals", "Atlanta Falcons", "Baltimore Ravens", "Buffalo Bills", "Carolina Panthers", "Chicago Bears", "Cincinnati Bengals", "Cleveland Browns", "Dallas Cowboys", "Denver Broncos", "Detroit Lions", "Green Bay Packers", "Houston Texans", "Indianapolis Colts", "Jacksonville Jaguars", "Kansas City Chiefs", "Las Vegas Raiders", "Los Angeles Chargers", "Los Angeles Rams", "Miami Dolphins", "Minnesota Vikings", "New England Patriots", "New Orleans Saints", "New York Giants", "New York Jets", "Philadelphia Eagles", "Pittsburgh Steelers", "San Francisco 49ers", "Seattle Seahawks", "Tampa Bay Buccaneers", "Tennessee Titans", "Washington Commanders"];
// How recruits are grouped when you log a whole game.
const ENTRY_GROUPS = [["Quarterbacks", ["QB"]], ["Halfbacks", ["HB"]], ["Fullbacks", ["FB"]], ["Receivers", ["WR"]], ["Tight ends", ["TE"]], ["Offensive line", ["LT", "LG", "C", "RG", "RT"]], ["Defensive line", ["LEDG", "REDG", "DT"]], ["Linebackers", ["SAM", "MIKE", "WILL"]], ["Secondary", ["CB", "FS", "SS"]], ["Kickers", ["K"]], ["Punters", ["P"]], ["Athletes", ["ATH"]]];
