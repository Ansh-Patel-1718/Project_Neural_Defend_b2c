// ─────────────────────────────────────────────────────────────
// Game content. All callers, banks, companies and people in the
// scenarios are fictional. Neural Defend facts come from
// neuraldefend.com (retrieved 12 Dec 2026) and are attributed.
// ─────────────────────────────────────────────────────────────
import type { VoiceProfile } from './sound';

export const ND_URL = 'https://neuraldefend.com/';
export const ND_SOURCE_DATE = '12 Dec 2026';

// ---------- progression ----------
export const RANKS = [
  { name: 'Rookie', xp: 0 },
  { name: 'Digital Explorer', xp: 150 },
  { name: 'Scam Detective', xp: 400 },
  { name: 'Cyber Guardian', xp: 800 },
  { name: 'Neural Defender', xp: 1400 },
  { name: 'Reality Master', xp: 2200 },
] as const;

export function rankFor(xp: number) {
  let i = 0;
  RANKS.forEach((r, idx) => { if (xp >= r.xp) i = idx; });
  const cur = RANKS[i]; const next = RANKS[i + 1];
  const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { index: i, rank: cur, next, pct };
}

export type AchievementId =
  | 'first-line' | 'voice-detective' | 'scam-survivor' | 'deepfake-hunter'
  | 'reality-guardian' | 'trust-master' | 'neural-defender';

export const ACHIEVEMENTS: Record<AchievementId, { name: string; desc: string; xp: number; color: string }> = {
  'first-line': { name: 'First Line of Defence', desc: 'Make your first safe decision on a suspicious call.', xp: 25, color: '#43E6A0' },
  'voice-detective': { name: 'Voice Detective', desc: 'Correctly identify 3 synthetic voices in Voice Reality.', xp: 60, color: '#36D9FF' },
  'scam-survivor': { name: 'Scam Survivor', desc: 'Finish a full Trust Arena run with at least 5 safe outcomes.', xp: 80, color: '#875CFF' },
  'deepfake-hunter': { name: 'Deepfake Hunter', desc: 'Spot 3 manipulated images in Visual Reality.', xp: 60, color: '#FF515B' },
  'reality-guardian': { name: 'Reality Guardian', desc: 'Close a Digital Forensics case with the right verdict.', xp: 70, color: '#36D9FF' },
  'trust-master': { name: 'Trust Master', desc: 'Get a safe outcome in every Trust Arena scenario.', xp: 150, color: '#43E6A0' },
  'neural-defender': { name: 'Neural Defender', desc: 'Play 5 different game modes and reach the final reveal.', xp: 200, color: '#875CFF' },
};

export type ModeId = 'rush' | 'banking' | 'arena' | 'voice' | 'forensics' | 'visual' | 'observatory' | 'powerups' | 'quick';
export const MODE_LABEL: Record<ModeId, string> = {
  rush: 'Call Rush (arcade)', banking: 'Banking Trust Simulator', arena: 'Trust Arena', voice: 'Voice Reality', forensics: 'Digital Forensics',
  visual: 'Visual Reality', observatory: 'Reality Observatory', powerups: 'Neuro Power-ups', quick: '30-Second Reality Test',
};

// ---------- power-ups (game mechanics — NOT product features) ----------
export type PowerUpId = 'scan' | 'shield' | 'check' | 'trace' | 'lock';
export const POWER_UPS: Record<PowerUpId, { name: string; short: string; desc: string; charges: number; xp: number; color: string; inspired: string }> = {
  scan: { name: 'Neuro Scan', short: 'Analyse the voice on the line', desc: 'Runs a simulated authenticity scan on the caller audio and shows a game report. The result comes from the scenario script, not a live model.', charges: 2, xp: 10, color: '#36D9FF', inspired: 'Inspired by the idea behind NeuroCall: checking a voice before you trust it.' },
  shield: { name: 'Voice Shield', short: 'Freeze the pressure', desc: 'Stops the decision timer and lists the warning signs in the conversation, so urgency can\'t rush you.', charges: 2, xp: 5, color: '#875CFF', inspired: 'Teaches the habit: slow down whenever a call creates urgency.' },
  check: { name: 'Reality Check', short: 'Reveal the verification path', desc: 'Highlights the option that confirms identity through a channel you control, such as a saved number, an official app or a family safe word.', charges: 2, xp: 5, color: '#43E6A0', inspired: 'Real-world equivalent: hang up and call back on a number you already trust.' },
  trace: { name: 'Call Trace', short: 'Investigate the caller ID', desc: 'Opens a simulated trace of the number. Caller ID can be spoofed, so a familiar name on screen proves nothing.', charges: 2, xp: 5, color: '#FFB547', inspired: 'Shows why a display name or number is not proof of identity.' },
  lock: { name: 'Trust Lock', short: 'Hold a risky transaction', desc: 'Arms once per scenario. If you approve a transfer or code, Trust Lock holds it and gives you one more chance to verify.', charges: 1, xp: 15, color: '#FF515B', inspired: 'Real-world equivalent: a cooling-off period or a second approver for payments.' },
};

// ---------- dialogue engine types ----------
export type Outcome = 'safe' | 'cautious' | 'risky' | 'scammed';
export type Choice = {
  label: string;
  next?: string;
  outcome?: Outcome;
  feedback?: string;
  verify?: boolean;   // the independent-verification path (Reality Check highlights it)
  transfer?: boolean; // money / code leaves your hands (Trust Lock can intercept)
};
export type DNode = { line: string; speaker?: 'caller' | 'system' | 'you'; choices: Choice[]; timer?: number };
export type Caller = { name: string; role: string; number: string; initials: string; hue: number; voice: VoiceProfile; displayAs?: string };
export type Scenario = {
  id: string; title: string; tag: string; difficulty: number; caller: Caller; context: string;
  synthetic: boolean; legit?: boolean; start: string; nodes: Record<string, DNode>;
  redFlags: string[]; lesson: string; trace: string;
};

// ---------- GAME MODE 1 — Banking Trust Simulator ----------
export const BANKING: Scenario = {
  id: 'banking', title: 'The Security Call', tag: 'Bank impersonation', difficulty: 2, synthetic: true,
  caller: { name: 'Arjun Mehta', role: 'Fraud Prevention, Meridian Bank', number: '+91 22 4000 1180', initials: 'AM', hue: 210, displayAs: 'Meridian Bank', voice: { pitch: 0.95, rate: 1.02, gender: 'm', seed: 1 } },
  context: 'Tuesday, 7:42 PM. You\'re cooking dinner when your phone lights up. The caller ID reads "Meridian Bank".',
  start: 'n1',
  trace: 'Number routed through a VoIP gateway. The "Meridian Bank" display name was set by the caller, so it proves nothing.',
  nodes: {
    n1: {
      line: 'Hello, this is Arjun from Meridian Bank\'s fraud prevention team. We noticed suspicious activity on your account: someone is trying to transfer forty-eight thousand rupees right now. We need to verify a few details to protect your money.',
      timer: 25,
      choices: [
        { label: 'Oh no! Please stop it. What do you need from me?', next: 'trustA' },
        { label: 'Before anything: which branch are you calling from, and what\'s your employee ID?', next: 'askB' },
        { label: 'I\'ll hang up and call the number printed on the back of my card.', outcome: 'safe', verify: true, feedback: 'You took back control of the channel. When you call the bank on a number you already trust, an impersonator can\'t follow you there.' },
      ],
    },
    trustA: {
      line: 'Thank you for acting fast. I\'m sending a six-digit security code to your phone now. Please read it back to me so I can block the transfer. We have less than two minutes.',
      timer: 18,
      choices: [
        { label: 'Read out the code: 4 8 2 9 1 7', outcome: 'scammed', transfer: true, feedback: 'That code was the authorisation for the transfer. A bank will never ask you to read a one-time code back to them, for any reason.' },
        { label: 'Wait. Banks never ask for OTPs. I\'m hanging up to call you back.', outcome: 'safe', verify: true, feedback: 'You caught the biggest red flag just in time: a request for a one-time code. You recovered well under pressure.' },
        { label: 'Can you prove you\'re from the bank first?', next: 'proof' },
      ],
    },
    askB: {
      line: 'Of course, that\'s exactly the caution we train customers to have. Employee ID M-B-2-0-4-1-7, Andheri East branch. But please understand: the transfer processes in three minutes, and after that I can\'t reverse it.',
      timer: 20,
      choices: [
        { label: 'Okay, that sounds legitimate. What do you need?', next: 'trustA' },
        { label: 'Then read me my account balance to prove it\'s really you.', next: 'proof' },
        { label: 'I\'ll call the bank\'s official number myself and quote your ID.', outcome: 'safe', verify: true, feedback: 'An ID number and a branch name cost a scammer nothing to make up. Calling back on the official number is the only check that counts.' },
      ],
    },
    proof: {
      line: 'For your security I can\'t read balances over the phone. But I can see your card ends in a four-digit number. Just confirm your full card number and expiry date and I\'ll freeze everything immediately.',
      timer: 15,
      choices: [
        { label: 'Fine, here are my card details.', outcome: 'scammed', transfer: true, feedback: 'The "proof" trick flipped the roles: you ended up verifying yourself to the caller. A bank already has your card number and never asks you for it.' },
        { label: 'No. You called me, so you prove who you are. I\'m hanging up.', outcome: 'safe', verify: true, feedback: 'Exactly. The person who started the call carries the burden of proof, and the safe way to settle it is to hang up and call back.' },
      ],
    },
  },
  redFlags: [
    'Unexpected call that creates panic ("someone is transferring money right now")',
    'A countdown designed to stop you thinking',
    'A request for an OTP, card number or PIN',
    'Caller ID that matches the bank. Display names can be spoofed.',
    'Confident, professional tone and a fake employee ID',
  ],
  lesson: 'AI voice tools can produce a calm, professional "bank officer" on demand, and caller ID can be faked. The voice and the number prove nothing. Your bank already knows your details and will never ask you to read back an OTP. Hang up and call the number on your card.',
};

// ---------- GAME MODE 2 — Trust Arena ----------
const v = (pitch: number, rate: number, gender: 'f' | 'm', seed: number): VoiceProfile => ({ pitch, rate, gender, seed });

export const ARENA: Scenario[] = [
  {
    id: 'family', title: 'The Family Emergency', tag: 'Cloned family voice', difficulty: 1, synthetic: true,
    caller: { name: 'Rohan', role: 'Your younger brother (it sounds exactly like him)', number: 'Unknown number', initials: 'R', hue: 28, voice: v(1.1, 1.18, 'm', 2) },
    context: 'Saturday, 11:58 PM. An unknown number calls. The voice is unmistakably your brother\'s. He\'s crying.',
    start: 'a',
    trace: 'Prepaid number activated 2 days ago. Your brother\'s real number is idle; he\'s asleep at home.',
    nodes: {
      a: {
        line: 'Bhai, it\'s me. Please don\'t be angry. I hit someone with the car and the police are here. I need twenty-five thousand right now for bail. Please don\'t tell Mom and Dad. My phone died, this is the officer\'s phone.',
        timer: 22,
        choices: [
          { label: 'Send the money to the account he gives you.', outcome: 'scammed', transfer: true, feedback: 'The scam relied on panic, secrecy ("don\'t tell Mom") and a new number. A few seconds of audio from social media is enough to clone a voice.' },
          { label: 'Ask: "What did we name our first dog?"', next: 'b' },
          { label: 'Ask for our family safe word.', outcome: 'safe', verify: true, feedback: 'A pre-agreed family safe word is one of the strongest defences against voice clones, because it was never posted online.' },
          { label: 'Hang up and call Rohan on his saved number.', outcome: 'safe', verify: true, feedback: 'You moved to a channel you control. Rohan picked up, half-asleep and confused. Crisis averted.' },
        ],
      },
      b: {
        line: 'Bhai, I can\'t think right now! The officer is shouting. Please, I\'ll explain everything later. Just send it, I\'m begging you!',
        timer: 14,
        choices: [
          { label: 'He\'s clearly panicking. Send it.', outcome: 'scammed', transfer: true, feedback: 'Dodging a personal question and turning up the emotion is a classic move. Personal trivia can also be scraped from social media, so it\'s weaker than a safe word.' },
          { label: '"I\'ll call you right back on your own phone."', outcome: 'safe', verify: true, feedback: 'Good recovery. When a question gets dodged, that alone is a reason to switch channels.' },
        ],
      },
    },
    redFlags: ['New number with a "dead phone" excuse', 'Extreme emotion and urgency', 'A demand for secrecy', 'Money needed right now through an unusual method'],
    lesson: 'Voice cloning makes "Hi Mom" scams sound real. Agree on a family safe word, and verify any emergency request by calling the person back on their known number.',
  },
  {
    id: 'courier', title: 'The Doorstep Call', tag: 'Possibly genuine', difficulty: 1, synthetic: false, legit: true,
    caller: { name: 'Swift Courier', role: 'Delivery partner', number: '+91 80 6100 2290', initials: 'SC', hue: 160, voice: v(1.0, 1.05, 'f', 3) },
    context: 'Wednesday, 2:10 PM. You\'re expecting a parcel. A delivery partner calls.',
    start: 'a',
    trace: 'Number matches the courier\'s published support line. No anomalies found.',
    nodes: {
      a: {
        line: 'Hi, I have a parcel for you from your online order. I\'m at your building gate, but nobody\'s answering the bell. Can I leave it with the security guard?',
        timer: 25,
        choices: [
          { label: 'Sure, leave it with security. Thanks!', outcome: 'safe', feedback: 'Correct. This call asked for nothing sensitive: no codes, no money, no app installs. Not every call is a scam, and knowing the red flags lets you relax when they\'re missing.' },
          { label: 'Hang up and report the number as a scam.', outcome: 'cautious', feedback: 'Better safe than sorry, but there were no red flags here. Being paranoid about everything wears you out. Watch for requests for codes, money, secrecy or urgency.' },
          { label: 'Offer to share the OTP from my order to confirm.', outcome: 'risky', feedback: 'Nobody asked for it, and you volunteered a code anyway. Delivery OTPs are only shown in person, at the door. Never read codes out over the phone.' },
        ],
      },
    },
    redFlags: ['None in this call. It asked for nothing sensitive.'],
    lesson: 'Real calls usually ask for little or nothing. The same red flags show up in almost every scam: an unsolicited request for money, codes, app installs or secrecy, plus pressure. When those are absent, a call is far lower risk.',
  },
  {
    id: 'superstar', title: 'The Superstar Giveaway', tag: 'Celebrity voice clone', difficulty: 2, synthetic: true,
    caller: { name: 'Kabir Raj', role: 'Bollywood superstar (fictional), or so it sounds', number: '+91 70XX XX9921', initials: 'KR', hue: 45, voice: v(0.9, 0.95, 'm', 10) },
    context: 'Sunday, 8:30 PM. You entered a fan contest on social media last week. Now "Kabir Raj", whose voice you\'ve heard in a hundred films, is calling you personally.',
    start: 'a',
    trace: 'The number belongs to a reseller SIM. Kabir Raj\'s official team has posted warnings about fake "lucky fan" calls.',
    nodes: {
      a: {
        line: 'Hello my friend! Kabir Raj here. Congratulations, you\'re one of five lucky fans who won a dinner with me and a brand new SUV! My team just needs a small registration fee of four thousand nine hundred rupees to process your prize. Can you pay it now? Offer closes tonight.',
        timer: 20,
        choices: [
          { label: 'Wow, it\'s really him! Pay the fee.', outcome: 'scammed', transfer: true, feedback: 'A famous voice is the easiest voice to clone, because there are hours of public audio. And any prize that costs money to claim is not a prize.' },
          { label: 'Check his verified social handle for the official contest announcement.', outcome: 'safe', verify: true, feedback: 'His verified page had a pinned post: "We never call fans asking for money." Checking the official source beats any voice.' },
          { label: 'Ask him to sing a line from his latest song.', outcome: 'risky', feedback: 'Clones can say or sing whatever the scammer types. A performance proves nothing. Only the official channel does.' },
        ],
      },
    },
    redFlags: ['A celebrity personally calling a fan', 'Pay a fee to receive a prize', '"Offer closes tonight"', 'Unverified number'],
    lesson: 'Celebrities have huge amounts of public audio, which makes their voices the easiest to clone. Real contests never charge winners, and the official announcement is always on verified channels.',
  },
  {
    id: 'celebinvest', title: 'The Celebrity Investment Tip', tag: 'Deepfake endorsement', difficulty: 3, synthetic: true,
    caller: { name: 'Jake Mercer', role: 'Hollywood action star (fictional), voice note', number: 'Voice note · forwarded many times', initials: 'JM', hue: 15, voice: v(0.85, 1.0, 'm', 11) },
    context: 'Thursday, 1:15 PM. A friend forwards a voice note from "Jake Mercer". It sounds exactly like the movie star.',
    start: 'a',
    trace: 'The link points to a domain registered 9 days ago. The audio matched lines from Jake Mercer\'s old interviews, re-synthesised.',
    nodes: {
      a: {
        line: 'Hey guys, Jake Mercer here. I don\'t usually share this, but I\'ve made more from this AI trading platform than from my last three movies. They\'re letting in my fans only for the next forty-eight hours. Deposit just two hundred dollars and it doubles in a week. Link\'s below. Trust me on this one.',
        timer: 22,
        choices: [
          { label: 'Deposit $200. If it\'s good enough for him…', outcome: 'scammed', transfer: true, feedback: 'Deepfake celebrity endorsements are one of the most common investment scams. "Guaranteed doubling" is the giveaway: no real investment promises that.' },
          { label: 'Search "Jake Mercer trading scam" and check his official accounts.', outcome: 'safe', verify: true, feedback: 'You found news reports that the clip was a deepfake, and his team had denied it. Ten seconds of searching saved your money.' },
          { label: 'Forward it to more friends so they don\'t miss out.', outcome: 'risky', feedback: 'You didn\'t lose money, but forwarding spreads the scam. Warn your friend instead.' },
        ],
      },
    },
    redFlags: ['Guaranteed high returns', 'Celebrity "secret" tip', 'Limited-time window', 'New, unknown website'],
    lesson: 'Scammers stitch celebrity voices and faces into fake endorsements. Famous does not mean verified. Check official accounts and news before trusting any money advice, especially "guaranteed" returns.',
  },
  {
    id: 'kbc', title: 'The Quiz-Show Lottery', tag: 'Fake TV quiz-show prize', difficulty: 2, synthetic: true,
    caller: { name: 'Rajiv Malhotra', role: 'Host of "Crorepati Quest" (fictional show)', number: '+92 3XX XXX 4410', initials: 'RM', hue: 50, voice: v(0.85, 0.95, 'm', 12) },
    context: 'Monday, 6:10 PM. An international number calls. The voice sounds like the famous host of a TV quiz show. There\'s even theme music playing in the background.',
    start: 'a',
    trace: 'The +92 prefix is an overseas number. The real show never calls winners for fees, and its official site lists this exact scam.',
    nodes: {
      a: {
        line: 'Namaskar! Congratulations, your mobile number has won twenty-five lakh rupees in the Crorepati Quest lucky draw! To release your prize, you only need to pay a processing and GST fee of twelve thousand five hundred rupees today. Shall I connect you to our manager?',
        timer: 20,
        choices: [
          { label: 'Yes! Pay the ₹12,500 fee.', outcome: 'scammed', transfer: true, feedback: 'You can\'t win a lottery you never entered, and genuine prizes never require a fee. The famous-sounding voice and the theme music were stage props.' },
          { label: '"I never entered any lucky draw." Hang up and check the show\'s official website.', outcome: 'safe', verify: true, feedback: 'Exactly. The show\'s official website warns that it never calls winners asking for money. You can report the number to the cybercrime helpline 1930.' },
          { label: '"Can I pay the fee out of the prize money instead?"', next: 'b' },
        ],
      },
      b: {
        line: 'Sorry, ji, R-B-I rules. Tax must be paid before transfer. Otherwise the prize goes to the next winner in thirty minutes. Our manager will share the account number on WhatsApp.',
        timer: 14,
        choices: [
          { label: 'Fine, send me the account number.', outcome: 'scammed', transfer: true, feedback: 'Real tax on winnings is deducted at source, never paid in advance to a personal account over WhatsApp.' },
          { label: 'No real prize works like that. Disconnect.', outcome: 'safe', verify: true, feedback: 'Right. A "fee before prize" demand is the scam itself.' },
        ],
      },
    },
    redFlags: ['A prize for a contest you never entered', 'A fee to release the prize', 'International number', 'Payment via WhatsApp account details', 'A deadline'],
    lesson: 'Fake quiz-show lottery calls are among the most common scams in India. Scammers now add celebrity-like voices and theme music to sound authentic. If you didn\'t enter, you didn\'t win, and a real prize never costs money to claim.',
  },
  {
    id: 'bankapp', title: 'The Support App', tag: 'Fake bank representative', difficulty: 2, synthetic: true,
    caller: { name: 'Neha', role: 'Card Services, Meridian Bank', number: '1800-XXX-0110', initials: 'N', hue: 210, displayAs: 'Meridian Bank', voice: v(1.05, 1.0, 'f', 4) },
    context: 'Thursday, 10:15 AM. "Meridian Bank" calls about your credit card.',
    start: 'a',
    trace: 'The 1800 number shown was spoofed. The call originated from an overseas VoIP provider.',
    nodes: {
      a: {
        line: 'Good morning. Your credit card has been temporarily blocked because of a KYC mismatch. To reactivate it, please install our "Meridian Secure Assist" app from the link I\'m texting you, so I can guide you through verification.',
        timer: 20,
        choices: [
          { label: 'Install the app from the link.', outcome: 'scammed', transfer: true, feedback: 'The "support app" was a remote-access tool. Once installed, the caller could see your screen and approve transactions. Banks don\'t ask you to install apps from links during a call.' },
          { label: 'Open my real banking app myself to check the card status.', outcome: 'safe', verify: true, feedback: 'Your official app showed the card was active and had no KYC issue. Checking through your own app or website defeats the scam.' },
          { label: 'Ask her to email me the details instead.', outcome: 'risky', feedback: 'Email can be spoofed as easily as caller ID. Moving to a channel the scammer controls doesn\'t help. Move to a channel you control.' },
        ],
      },
    },
    redFlags: ['Card "blocked" out of nowhere', 'Install an app from a link', 'Screen sharing or remote guidance'],
    lesson: 'Remote-access "support apps" let scammers watch and control your phone. Install apps only from the official store and only when you went looking for them yourself, never because a caller told you to.',
  },
  {
    id: 'ceo', title: 'The CEO Fraud Call', tag: 'Executive voice clone', difficulty: 3, synthetic: true,
    caller: { name: 'Vikram Rao', role: 'CEO, Northwind Logistics (your company)', number: '+91 98XX XX4412', initials: 'VR', hue: 265, voice: v(0.85, 0.98, 'm', 5) },
    context: 'Friday, 4:47 PM. You work in finance. Your CEO, whose voice you know from every all-hands, calls your mobile.',
    start: 'a',
    trace: 'The number isn\'t in the company directory. The CEO\'s calendar shows him on a flight to Singapore until 9 PM.',
    nodes: {
      a: {
        line: 'Hi, Vikram here. I\'m about to walk into a meeting with investors, so I\'ll be quick. We\'re closing an acquisition and I need you to wire one point five crore to our new vendor before five. Keep this strictly confidential, even from your manager. I\'m counting on you.',
        timer: 18,
        choices: [
          { label: 'Process the wire. It\'s the CEO.', outcome: 'scammed', transfer: true, feedback: 'Authority plus urgency plus secrecy is the CEO-fraud formula. Companies have lost millions to cloned executive voices on calls.' },
          { label: '"Can you send this by email?"', next: 'b' },
          { label: 'Follow policy: call him back on his directory number and get a second approver.', outcome: 'safe', verify: true, feedback: 'Callback through the directory plus dual approval is exactly what finance controls exist for. His assistant confirmed he was in the air.' },
        ],
      },
      b: {
        line: 'Fine, you\'ll get it in two minutes from my personal account. My corporate mail is acting up. Just don\'t loop anyone in. This deal leaks, we lose it.',
        timer: 14,
        choices: [
          { label: 'The email arrived, so process it.', outcome: 'scammed', transfer: true, feedback: 'A personal email account confirmed nothing. The attacker simply controlled two channels instead of one.' },
          { label: 'Personal email plus secrecy? Escalate to my manager and verify.', outcome: 'safe', verify: true, feedback: 'You noticed the second channel was also under the caller\'s control. Escalating breaks the secrecy the scam depends on.' },
        ],
      },
    },
    redFlags: ['Unusual payment to a new vendor', 'Bypass normal approvals', '"Keep it confidential"', 'Unreachable executive with an excuse'],
    lesson: 'A familiar executive voice can be cloned from earnings calls or interviews. Every payment request should go through process: callback on a known number and a second approver, however senior the caller sounds.',
  },
  {
    id: 'support', title: 'The Account Takeover', tag: 'Fraudulent customer support', difficulty: 3, synthetic: true,
    caller: { name: 'Daniel', role: 'Security Desk, CloudNest', number: '+1 (650) 555-0142', initials: 'D', hue: 190, displayAs: 'CloudNest Support', voice: v(1.0, 1.04, 'm', 6) },
    context: 'Monday, 9:05 AM. You use CloudNest to store family photos and documents. "CloudNest Support" calls.',
    start: 'a',
    trace: 'CloudNest doesn\'t make outbound support calls. The number belongs to a recently registered virtual line.',
    nodes: {
      a: {
        line: 'Hi, Daniel from CloudNest security. We\'ve detected a login to your account from another country. To lock the attacker out, I\'ll trigger a verification code to your phone. Read it to me and I\'ll secure the account.',
        timer: 18,
        choices: [
          { label: 'Read the code to Daniel.', outcome: 'scammed', transfer: true, feedback: 'The code was the password-reset code for your account. Reading it out handed over your photos, documents and recovery email.' },
          { label: 'Decline, then log in through the official app and check my security settings.', outcome: 'safe', verify: true, feedback: 'The official app showed no foreign logins. You changed your password and turned on stronger two-factor authentication. Well handled.' },
          { label: '"Can you tell me where the login came from first?"', next: 'b' },
        ],
      },
      b: {
        line: 'Sure, it was from Lagos, Nigeria, at six-oh-two this morning. Every second counts here. The code should be on your screen now.',
        timer: 12,
        choices: [
          { label: 'That\'s specific enough. Read the code.', outcome: 'scammed', transfer: true, feedback: 'Specific details sound credible, but they cost nothing to invent. The request for a code was the real tell.' },
          { label: 'Specific, but unverifiable. Hang up and check in the app.', outcome: 'safe', verify: true, feedback: 'Right. Details aren\'t evidence. Checking in the app is.' },
        ],
      },
    },
    redFlags: ['Unsolicited "security" call', 'A request to read back a code', 'Fake specifics to build trust'],
    lesson: 'One-time codes are your keys. Anyone who asks for one is trying to get in. Legitimate services never need you to read a code to them.',
  },
  {
    id: 'realbank', title: 'The Genuine Alert', tag: 'Possibly genuine', difficulty: 4, synthetic: false, legit: true,
    caller: { name: 'Meridian Bank', role: 'Automated fraud alert, then an agent', number: '+91 22 4000 1180', initials: 'MB', hue: 210, displayAs: 'Meridian Bank', voice: v(1.0, 0.98, 'f', 7) },
    context: 'Sunday, 1:30 PM. You just bought an expensive laptop online. Your bank calls.',
    start: 'a',
    trace: 'Inconclusive. Caller ID can\'t be trusted either way, which is why you verify through a channel you control.',
    nodes: {
      a: {
        line: 'Hello, this is Meridian Bank. We flagged a purchase of one lakh twelve thousand rupees on your card. We will never ask you for a PIN, password or code. If you don\'t recognise it, please call us back on the number printed on your card.',
        timer: 25,
        choices: [
          { label: 'Call back on the number printed on the card to confirm.', outcome: 'safe', verify: true, feedback: 'This was a genuine alert, and calling back was still the right move. Verifying costs a legitimate caller nothing. Notice it asked for no data at all.' },
          { label: 'Panic, then share my card details "to be safe".', outcome: 'scammed', transfer: true, feedback: 'Even on a real call, volunteering card details is a habit scammers rely on. The bank explicitly said it would never ask.' },
          { label: 'Ignore it completely. All bank calls are scams.', outcome: 'cautious', feedback: 'Ignoring a real fraud alert could leave a stolen card active. The right balance is to verify, not to ignore.' },
        ],
      },
    },
    redFlags: ['None. It asked for no data and pointed you to an official number.'],
    lesson: 'Genuine institutions send you back to official channels. Scammers try to keep you on their line. When in doubt, verify, and the right answer stays the same whether the call is real or fake.',
  },
  {
    id: 'authority', title: 'The "Digital Arrest"', tag: 'Fake government authority', difficulty: 4, synthetic: true,
    caller: { name: 'Inspector R. Sharma', role: '"Cyber Crime Cell"', number: '+91 11 2XXX 7781', initials: 'RS', hue: 0, voice: v(0.8, 0.95, 'm', 8) },
    context: 'Tuesday, 3:20 PM. A man claiming to be a police officer calls. He sounds stern and official, with radio chatter in the background.',
    start: 'a',
    trace: 'Background "radio chatter" matched a looping audio file. No police unit makes arrests over video calls.',
    nodes: {
      a: {
        line: 'This is Inspector Sharma, Cyber Crime Cell. A parcel in your name containing illegal items was seized at customs. You are under digital arrest. Stay on this video call, do not contact anyone, and transfer your savings to an R-B-I verification account until your name is cleared.',
        timer: 16,
        choices: [
          { label: 'Comply. I don\'t want to be arrested.', outcome: 'scammed', transfer: true, feedback: '"Digital arrest" isn\'t a real legal procedure. Police don\'t hold people on video calls or ask for money to "verify" accounts.' },
          { label: 'Hang up and report it to the cybercrime helpline 1930 / cybercrime.gov.in.', outcome: 'safe', verify: true, feedback: 'Exactly right. In India you can report it on the national cybercrime helpline 1930 or at cybercrime.gov.in. Real police use real processes.' },
          { label: 'Ask for his badge number and keep talking.', outcome: 'risky', feedback: 'Every minute on the call gives them more chances to frighten you. A badge number is easy to invent. Disconnect and verify.' },
        ],
      },
    },
    redFlags: ['Threat of arrest over a call', '"Don\'t tell anyone"', 'Money to "clear your name"', 'Pressure to stay on video'],
    lesson: 'Authority scams use fear instead of urgency. No real agency arrests people over video or asks for funds to be "verified". Hang up and report it.',
  },
  {
    id: 'mfa', title: 'The Colleague\'s Request', tag: 'Cloned voice, confidential access', difficulty: 5, synthetic: true,
    caller: { name: 'Priya Nair', role: 'IT Lead, your company (you\'ve worked with her for 2 years)', number: '+91 99XX XX2031', initials: 'PN', hue: 320, voice: v(1.08, 1.02, 'f', 9) },
    context: 'Wednesday, 6:55 PM. Priya from IT calls. It sounds exactly like her: same laugh, same way of saying your name.',
    start: 'a',
    trace: 'The number differs from Priya\'s directory number by two digits. Priya is currently in an all-hands in another office.',
    nodes: {
      a: {
        line: 'Hey! Sorry to catch you so late. We\'re migrating everyone to the new MFA system tonight and your account\'s stuck. You\'ll get a push notification in a sec. Just tap approve and you\'re done. Quick one, I promise, ha.',
        timer: 12,
        choices: [
          { label: 'Tap approve. It\'s Priya.', outcome: 'scammed', transfer: true, feedback: 'The push was a real login attempt by an attacker who already had your password. Approving it gave them access to company systems.' },
          { label: 'Deny the push and call the IT helpdesk through the official channel.', outcome: 'safe', verify: true, feedback: 'The helpdesk confirmed there was no migration. Security reset your password, and you stopped a breach.' },
          { label: 'Message Priya on the work chat to double-check.', outcome: 'safe', verify: true, feedback: 'A separate, authenticated channel you already use works too. Priya replied: "That wasn\'t me!!"' },
        ],
      },
    },
    redFlags: ['An approval prompt you didn\'t start', 'After-hours timing', 'A casual "quick one" framing', 'Number is close to, but not the same as, her real one'],
    lesson: 'The most convincing clones are voices you know well. Never approve an MFA prompt you didn\'t trigger, whoever asks. Check through a separate channel you already trust.',
  },
];

// ---------- 30-Second Reality Test ----------
export const QUICK_ITEMS: { text: string; channel: string; answer: 'verify' | 'ok'; why: string }[] = [
  { channel: 'Voice call', text: '"Hi, it\'s your bank. Read me the OTP we just sent so we can cancel the fraud."', answer: 'verify', why: 'No bank asks for an OTP.' },
  { channel: 'Voice note', text: '"Mum, it\'s me, new number. Need ₹10k for rent today, explain later."', answer: 'verify', why: 'New number plus money plus urgency. Call their saved number.' },
  { channel: 'Voice call', text: '"Your parcel is at the gate. Shall I leave it with the guard?"', answer: 'ok', why: 'Nothing sensitive was requested.' },
  { channel: 'Video call', text: '"CEO here. Wire the vendor payment now and skip the approval chain."', answer: 'verify', why: 'Bypassing process is the red flag.' },
  { channel: 'Voice call', text: '"Doctor\'s clinic calling to confirm your appointment tomorrow at 10."', answer: 'ok', why: 'A confirmation with no data requested.' },
  { channel: 'Voice call', text: '"Tech support: install this screen-share app so I can fix your account."', answer: 'verify', why: 'Remote-access apps put a stranger in control of your device.' },
  { channel: 'Voice call', text: '"Police: you\'re under digital arrest. Stay on camera and transfer funds."', answer: 'verify', why: '"Digital arrest" isn\'t real.' },
  { channel: 'Voice call', text: '"We flagged a purchase. Please call the number on your card if it wasn\'t you."', answer: 'ok', why: 'It points you to an official channel and asks for nothing.' },
  { channel: 'Voice call', text: '"IT here. Approve the login prompt you\'re about to receive."', answer: 'verify', why: 'Never approve an MFA push you didn\'t start.' },
  { channel: 'Voice note', text: '"Hey, running 10 minutes late, order me a coffee?"', answer: 'ok', why: 'Low stakes, and no codes or transfers involved.' },
  { channel: 'Voice call', text: '"You won a lottery! Pay a small processing fee to release the prize."', answer: 'verify', why: 'Paying to receive a prize is always a scam.' },
  { channel: 'Voice call', text: '"Electricity board: pay in 30 minutes or your power gets cut tonight."', answer: 'verify', why: 'Threats with a deadline. Check through the official app.' },
];

// ---------- Neural Defend: verified product ecosystem ----------
export const PRODUCTS = [
  { id: 'arcas', name: 'ARCAS', kind: 'Foundation models', status: 'Core technology',
    what: 'Neural Defend\'s proprietary, in-house foundation models. The site lists Arcas 290M and Arcas 90M as audio models and ARCAS 1B as the image model.',
    problem: 'Telling AI-generated or manipulated media apart from authentic media.',
    game: 'Voice Reality and Visual Reality show how unreliable human senses are. ARCAS is the kind of model built to do this at machine scale.' },
  { id: 'neurocall', name: 'NeuroCall', kind: 'Live voice instrument', status: 'Live',
    what: 'Real-time voice protection against AI-generated calls and voice-cloning risk.',
    problem: 'Cloned voices on phone and customer calls, as in the Banking Simulator and Trust Arena.',
    game: 'Neuro Scan is a simulated stand-in for the idea of checking a voice in real time.' },
  { id: 'neuroverify', name: 'NeuroVerify', kind: 'API decision instrument', status: 'Live',
    what: 'Image and video detection via API, built for KYC and digital-onboarding workflows. It flags AI-generated identity media for manual review.',
    problem: 'Fake faces and documents entering onboarding and verification flows.',
    game: 'Visual Reality: your eyes can be fooled, so the check belongs inside the workflow.' },
  { id: 'neurodetect', name: 'NeuroDetect', kind: 'Forensic investigation instrument', status: 'Live',
    what: 'Media investigation and forensics for investigation teams.',
    problem: 'Investigators who need to examine suspicious audio, images and video as evidence.',
    game: 'Digital Forensics puts you at a simplified, fictional version of that workstation.' },
  { id: 'neuromeeting', name: 'NeuroMeeting', kind: 'Live presence instrument', status: 'Coming soon',
    what: 'Live meeting protection and live-person verification.',
    problem: 'Deepfaked participants in video meetings, like the CEO-fraud pattern.',
    game: 'The CEO Fraud Call shows why presence on a call is not proof of identity.' },
] as const;

// ---------- Credibility (as published on neuraldefend.com) ----------
export const CREDIBILITY = {
  certifications: [
    { name: 'ISO/IEC 27001', area: 'Information security' },
    { name: 'ISO/IEC 27701', area: 'Privacy information' },
    { name: 'ISO/IEC 42001', area: 'AI management' },
    { name: 'SOC 2 Type II', area: 'Audited security controls' },
  ],
  awards: [
    { title: 'First place, Everything AI Startup Pitch', by: 'NY Tech Week 2026, presented by a16z' },
    { title: 'Best Cybersecurity Startup Award', by: 'India AI Impact Summit 2026 (CyberPeace)' },
    { title: 'Top Cybersecurity Startup in India', by: 'DSCI, 2025' },
    { title: 'India\'s Top 12 AI Innovators', by: 'NPCI, NVIDIA, Global Fintech Fest, 2025' },
    { title: '1st Runner-Up, DSCI Innovation Box', by: '2025' },
    { title: 'Pitch for Business (selected recognition)', by: 'HDFC Bank, 2025' },
  ],
  customers: ['DIRO', 'Z Media', 'Tata Communications', 'Capgemini', 'Samsung NEXT', 'FinChat'],
  backers: ['Inflection Point Ventures', 'Techstars San Francisco', 'Soonicorn Ventures', 'MIT SBXI', 'Google for Startups', 'NVIDIA Inception', 'Microsoft for Startups', 'OpenAI', 'AWS Startups'],
  research: 'Built by researchers from MIT and Intel.',
  benchmarks: [
    { k: 'Audio', v: 'Arcas 290M and Arcas 90M tie for first among 28 systems on the Podonos benchmark (99.93%).' },
    { k: 'Image', v: 'ARCAS 1B ranks first among 36 systems on VendorBench-100 (MCC 0.876).' },
    { k: 'Speed', v: 'Detects supported media in under 200 ms; deployment claimed "live in under 24 hours".' },
  ],
};

// ---------- verified public statistics (Reality Observatory) ----------
export const REAL_STATS = [
  { value: '$16.6B', label: 'Losses reported to the FBI\'s IC3 in 2024, a record and up 33% on 2023', src: 'FBI IC3 2024 Internet Crime Report', url: 'https://www.ic3.gov/AnnualReport/Reports/2024_IC3Report.pdf' },
  { value: '83%', label: 'Share of those 2024 losses ($13.7B) from cyber-enabled fraud', src: 'FBI IC3 2024 Internet Crime Report', url: 'https://www.ic3.gov/AnnualReport/Reports/2024_IC3Report.pdf' },
  { value: '1 in 4', label: 'Adults surveyed who had experienced an AI voice scam or knew someone who had (7,054 people, 7 countries)', src: 'McAfee, "Beware the Artificial Impostor", May 2023', url: 'https://www.mcafee.com/blogs/ai-security/artificial-imposters-cybercriminals-turn-to-ai-voice-cloning-for-a-new-breed-of-scam/' },
  { value: '77%', label: 'Of AI voice-scam victims in that survey who said they lost money', src: 'McAfee, May 2023', url: 'https://www.businesswire.com/news/home/20230501005587/en' },
  { value: '70%', label: 'Of respondents who weren\'t confident they could tell a cloned voice from a real one', src: 'McAfee, May 2023', url: 'https://www.helpnetsecurity.com/2023/05/08/ai-voice-scam/' },
  { value: '3 sec', label: 'Of audio McAfee researchers found was enough to clone a voice', src: 'McAfee Labs, May 2023', url: 'https://www.businesswire.com/news/home/20230501005587/en' },
];

// ---------- demo leaderboard (clearly labelled demo data) ----------
export const DEMO_PLAYERS = [
  { name: 'cipher_nova', xp: 2480, acc: 91, avatar: 3, weekly: 640 },
  { name: 'ishaan.k', xp: 2105, acc: 88, avatar: 1, weekly: 410 },
  { name: 'ghostline', xp: 1890, acc: 84, avatar: 5, weekly: 720 },
  { name: 'meera_sec', xp: 1640, acc: 86, avatar: 2, weekly: 380 },
  { name: 'packetwolf', xp: 1420, acc: 79, avatar: 4, weekly: 290 },
  { name: 'aanya.dev', xp: 1210, acc: 82, avatar: 0, weekly: 510 },
  { name: 'zero_trust_z', xp: 980, acc: 74, avatar: 3, weekly: 160 },
  { name: 'kabir_404', xp: 760, acc: 70, avatar: 1, weekly: 240 },
  { name: 'lumen', xp: 520, acc: 68, avatar: 2, weekly: 120 },
  { name: 'tara.h', xp: 310, acc: 63, avatar: 5, weekly: 90 },
];
export const DEMO_FRIENDS = ['ishaan.k', 'aanya.dev', 'kabir_404', 'tara.h'];

export const AVATAR_HUES = [265, 190, 150, 320, 28, 210];
