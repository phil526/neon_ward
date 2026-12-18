// The opening: the drive in, OVA style (letterbox, slow pans, light sliding across the face), then straight into Stage 1.
import { IMG } from './assets';
import { W, H } from './game';

interface Shot { img: string; dur: number; z0: number; z1: number; x0: number; x1: number; y0: number; y1: number; fx?: 'lamps' | 'streaks' | 'face' | 'glow' | 'tape' | 'rain' | 'photo' | 'gate' | 'title' | 'tide'; text?: string; who?: string; credit?: [string, string]; cpos?: 'tl' | 'bl' | 'tr' | 'br' | 'c'; crop?: [number, number, number, number]; vid?: string }
// OVA opening titles: slow pans, credits fading in over the pictures, a title card, then the arrival
export const SHOTS_REN: Shot[] = [
  { img: 'op_garage', dur: 4.4, z0: 1.18, z1: 1.04, x0: 0, x1: 0, y0: 0.04, y1: 0, fx: 'lamps', credit: ['NEON WARD PROJECT', 'presents'], cpos: 'c' },
  { img: 'op_rain', dur: 4.0, z0: 1.22, z1: 1.04, x0: 0, x1: 0, y0: -0.06, y1: 0.03, fx: 'rain', credit: ['an original video action story', ''], cpos: 'br' },
  { img: 'op_pullout', dur: 3.0, z0: 1.05, z1: 1.18, x0: -0.04, x1: 0.05, y0: 0, y1: 0.02, text: 'Six months since the quake split Kurozaki Ward open.', who: 'REN' },
  { img: 'op_eyes', dur: 3.4, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'Six months of people going in... and nobody coming out.', who: 'REN', credit: ['REN ASAGIRI', 'private eye'], cpos: 'tl' },
  { img: 'op_dash', dur: 3.4, z0: 1.12, z1: 1.02, x0: 0.04, x1: -0.02, y0: 0, y1: 0, fx: 'streaks', text: 'They sealed the whole ward. Walls, wire, soldiers.', who: 'REN' },
  { img: 'op_photo', dur: 3.6, z0: 1.02, z1: 1.16, x0: -0.02, x1: 0.02, y0: 0.02, y1: 0, fx: 'photo', text: 'The client\'s daughter rode the last train in. Mio. Seventeen.', who: 'REN', credit: ['MIO', 'the girl on the last train'], cpos: 'tr' },
  { img: 'op_face', dur: 3.4, z0: 1.02, z1: 1.12, x0: 0, x1: 0.02, y0: 0.02, y1: -0.02, fx: 'face', text: 'Nobody else is going in after her.', who: 'REN' },
  { img: 'op_skyline', dur: 4.0, z0: 1.0, z1: 1.16, x0: 0, x1: 0, y0: 0.03, y1: -0.02, fx: 'glow', text: 'TOKYO, 1999.  KUROZAKI WARD - SEALED BY ORDER OF THE GOVERNMENT.' },
  { img: 'op_gate', dur: 4.2, z0: 1.16, z1: 1.02, x0: 0.03, x1: -0.03, y0: 0, y1: 0.02, fx: 'gate', text: 'And every night, the last train still runs in. Empty.', who: 'REN', credit: ['and', 'THE CONDUCTOR'], cpos: 'bl' },
  { img: '', dur: 3.8, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, fx: 'title' },
  { img: 'op_arrive', dur: 3.6, z0: 1.04, z1: 1.2, x0: 0.03, x1: 0.06, y0: 0, y1: 0.03, fx: 'tape', text: 'Somebody has to bring her home.', who: 'REN' },
];
// Kyoko's opening: the Ministry car at the quarantine line, the file on patient zero, the overrun ward
export const SHOTS_KYO: Shot[] = [
  { img: 'op_k_car', dur: 4.6, z0: 1.22, z1: 1.04, x0: 0, x1: 0, y0: -0.05, y1: 0.03, fx: 'rain', credit: ['NEON WARD PROJECT', 'presents'], cpos: 'c' },
  { img: 'op_k_file', dur: 3.6, z0: 1.04, z1: 1.16, x0: -0.02, x1: 0.02, y0: 0.02, y1: 0, fx: 'photo', text: 'Ministry file 0-6. Patient zero was admitted to Shinsen General.', who: 'KYOKO', credit: ['an original video action story', ''], cpos: 'br' },
  { img: 'op_k_face', dur: 3.6, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'The army calls it an outbreak. The Ministry knows better.', who: 'KYOKO', credit: ['KYOKO SHIBA', 'Ministry exorcist'], cpos: 'tl' },
  { img: 'op_k_city', dur: 4.0, z0: 1.0, z1: 1.16, x0: 0, x1: 0, y0: 0.03, y1: -0.02, fx: 'glow', text: 'TOKYO, 1999.  SHINSEN, KUROZAKI WARD - OVERRUN.' },
  { img: 'op_k_tanto', dur: 3.4, z0: 1.12, z1: 1.02, x0: 0.04, x1: -0.02, y0: 0, y1: 0, fx: 'streaks', text: 'Find the source. Seal it. Burn the rest.', who: 'KYOKO', credit: ['and', 'THE MATRON'], cpos: 'bl' },
  { img: '', dur: 3.8, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, fx: 'title' },
  { img: 'op_k_gate', dur: 3.6, z0: 1.04, z1: 1.2, x0: 0.03, x1: 0.06, y0: 0, y1: 0.03, fx: 'tape', text: 'Nobody goes past the line. Except me.', who: 'KYOKO' },
];
// v22: a short story cutscene before each later stage (stage 1 has the opening): where the hunt goes next, who waits there
const PAN = (img: string, dur: number, text: string, who: string): Shot => ({ img, dur, z0: 1.2, z1: 1.32, x0: -0.12, x1: 0.12, y0: 0.02, y1: 0, text, who });
export const STAGE_CS: Record<string, Shot[]> = {
  // v75 Philip 18 Dec: the anime opening, six Seedance 2.6 shots cut into one 90 s clip (video/op_anime.mp4), credits over it, OVA score under it
  op: [
    { vid: 'op_anime', img: 'op_garage', dur: 7, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '', credit: ['NEON WARD PROJECT', 'presents'], cpos: 'c' },
    { vid: 'op_anime', img: 'op_garage', dur: 8, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '', credit: ['REN ASAGIRI', 'private eye'], cpos: 'bl' },
    { vid: 'op_anime', img: 'op_dash', dur: 15, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '', credit: ['an original video action story', ''], cpos: 'br' },
    { vid: 'op_anime', img: 'op_photo', dur: 8, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '', credit: ['MIO', 'the girl on the last train'], cpos: 'tr' },
    { vid: 'op_anime', img: 'op_gate', dur: 7, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '' },
    { vid: 'op_anime', img: 'op_k_car', dur: 15, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '', credit: ['KYOKO SHIBA', 'ministry exorcist'], cpos: 'tl' },
    { vid: 'op_anime', img: 'op_gate', dur: 15, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '', credit: ['and', 'THE CONDUCTOR'], cpos: 'bl' },
    { vid: 'op_anime', img: 'op_arrive', dur: 8.5, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '' },
    { vid: 'op_anime', img: 'op_arrive', dur: 6.5, z0: 1, z1: 1, x0: 0, x1: 0, y0: 0, y1: 0, text: '', credit: ['N E O N   W A R D', 'a supernatural action story'], cpos: 'c' },
  ],
  // stage 6 (shared): THE LAST STOP. Each fighter sees the other one waiting for them.
  ren6: [
    { vid: 'cs_ren6', img: 'cs_f_crater', dur: 7, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'gate', text: 'Every line in the ward ends here, in a crater where Kurozaki Terminal used to be. Somebody was already standing at the edge.', who: 'REN' },
    { ...PAN('bg_f_platform', 8, 'The last train is waiting at the platform. Doors open. Lights on. Nobody aboard.', 'REN'), vid: 'cs_ren6' },
    { vid: 'cs_ren6', img: 'cs_f_standoff', dur: 3.75, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'streaks', text: 'And somebody got here before me. The Ministry\'s exorcist.', who: 'REN', credit: ['KYOKO SHIBA', 'ministry exorcist'], cpos: 'tr' },
    { vid: 'cs_ren6', img: 'face_lastpass', dur: 3.75, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'The train fed it every soul in the ward. Now it wants the one it was built for.', who: 'REN', credit: ['THE LAST PASSENGER', 'end of the line'], cpos: 'bl' },
    { vid: 'cs_ren6', img: 'cs_f_vessel', dur: 3.75, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'gate', text: 'Mio. Asleep inside it, like its beating heart.', who: 'REN' },
    { vid: 'cs_ren6', img: 'op_face', dur: 3.75, z0: 1.02, z1: 1.12, x0: 0, x1: 0.02, y0: 0.02, y1: -0.02, fx: 'face', text: 'End of the line. For you. Not for her.', who: 'REN' },
  ],
  kyo6: [
    { vid: 'cs_kyo6', img: 'cs_f_crater', dur: 7, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'gate', text: 'The file, the pipes, the trains. Every road in the ward ends in this crater.', who: 'KYOKO' },
    { ...PAN('bg_f_platform', 8, 'The last train sits at the platform with its doors open, waiting to leave.', 'KYOKO'), vid: 'cs_kyo6' },
    { vid: 'cs_kyo6', img: 'cs_f_standoff', dur: 3.75, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'streaks', text: 'And a private eye who doesn\'t know when to go home.', who: 'KYOKO', credit: ['REN ASAGIRI', 'private eye'], cpos: 'tr' },
    { vid: 'cs_kyo6', img: 'face_lastpass', dur: 3.75, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'The Ministry called it the Last Passenger. They built the train to feed it.', who: 'KYOKO', credit: ['THE LAST PASSENGER', 'end of the line'], cpos: 'bl' },
    { vid: 'cs_kyo6', img: 'cs_f_vessel', dur: 3.75, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'gate', text: 'The girl is its vessel. Seal it, and she goes with it. Orders.', who: 'KYOKO' },
    { vid: 'cs_kyo6', img: 'op_k_face', dur: 3.75, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'Orders can burn. We tear her out first.', who: 'KYOKO' },
  ],
  // the ending, after the Last Passenger falls (one per fighter), then back to the title
  // endings: the MAGI-2 clip (15 s) runs under the first three captions and holds its last frame for THE END; stills are the fallback
  end_ren: [
    { vid: 'end_ren', img: 'cs_f_end', dur: 5, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'glow', text: 'The gates closed one by one. By sunrise the ward was quiet for the first time in six months.', who: 'REN' },
    { vid: 'end_ren', img: 'cs_f_end', dur: 5, z0: 1.7, z1: 1.82, x0: 0.2, x1: 0.22, y0: 0.03, y1: 0.03, fx: 'glow', text: 'Mio woke up on the platform and asked me what day it was.', who: 'REN' },
    { vid: 'end_ren', img: 'op_face', dur: 5.2, z0: 1.02, z1: 1.12, x0: 0, x1: 0.02, y0: 0.02, y1: -0.02, fx: 'face', text: 'Kyoko was gone before the army came. She left her card. The word Ministry was crossed out.', who: 'REN' },
    { vid: 'end_ren', img: 'cs_f_end', dur: 4.6, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'glow', text: '', credit: ['THE END', 'thank you for playing NEON WARD'], cpos: 'c' },
  ],
  end_kyo: [
    { vid: 'end_kyo', img: 'cs_f_end', dur: 5, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'glow', text: 'The gates closed one by one. By sunrise the ward was quiet for the first time in six months.', who: 'KYOKO' },
    { vid: 'end_kyo', img: 'cs_f_end', dur: 5, z0: 1.7, z1: 1.82, x0: 0.2, x1: 0.22, y0: 0.03, y1: 0.03, fx: 'glow', text: 'The girl walked home with the detective. Nobody from the Ministry came to collect her.', who: 'KYOKO' },
    { vid: 'end_kyo', img: 'op_k_face', dur: 5.2, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'I wrote the report. One line. Case closed.', who: 'KYOKO' },
    { vid: 'end_kyo', img: 'cs_f_end', dur: 4.6, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'glow', text: '', credit: ['THE END', 'thank you for playing NEON WARD'], cpos: 'c' },
  ],
  ren4: [
    { vid: 'cs_ren4', img: 'cs_r4_proc', dur: 7, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'glow', text: 'For one night Mio was safe. Then the dancers came, and she walked out with them like she was dreaming.', who: 'REN' },
    { ...PAN('bg_r4_row', 8, 'Red Lantern Row. Before the quake it sold dreams by the hour.', 'REN'), vid: 'cs_ren4' },
    { vid: 'cs_ren4', img: 'face_madam', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'The Madam owns every house on the Row. They say she wears the face of everyone who owed her.', who: 'REN', credit: ['THE MADAM', 'of a hundred masks'], cpos: 'bl' },
    { vid: 'cs_ren4', img: 'cs_r4_mask', dur: 5.0, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'gate', text: 'She doesn\'t want Mio\'s soul. She wants her face.', who: 'REN' },
    { vid: 'cs_ren4', img: 'op_face', dur: 5.0, z0: 1.02, z1: 1.12, x0: 0, x1: 0.02, y0: 0.02, y1: -0.02, fx: 'face', text: 'She can try taking mine first.', who: 'REN' },
  ],
  kyo4: [
    { vid: 'cs_kyo4', img: 'cs_k4_flood', dur: 7, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'tide', text: 'The stone held. But black water was seeping out of the crack, running downhill into the city drains.', who: 'KYOKO' },
    { ...PAN('bg_k4_channel', 8, 'The Floodworks. Built to save Tokyo from typhoons. Now it is full of the drowned.', 'KYOKO'), vid: 'cs_kyo4' },
    { vid: 'cs_kyo4', img: 'face_hag', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'tide', text: 'The fishermen called her the River Hag. She keeps everyone the river takes.', who: 'KYOKO', credit: ['THE RIVER HAG', 'mother of the drowned'], cpos: 'bl' },
    { vid: 'cs_kyo4', img: 'cs_k4_hag', dur: 5.0, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'tide', text: 'The Ministry has been pumping its dead into her water. She has been counting them.', who: 'KYOKO' },
    { vid: 'cs_kyo4', img: 'op_k_face', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'Time somebody pulled the plug.', who: 'KYOKO' },
  ],
  kyo5: [
    { vid: 'cs_kyo5', img: 'cs_k5_tower', dur: 7, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'gate', text: 'Every pipe ran to one building. The Ministry Tower, lit at three in the morning like nothing was wrong.', who: 'KYOKO' },
    { ...PAN('bg_k5_lobby', 8, 'Thirty floors of offices. Every desk still has somebody sitting at it.', 'KYOKO'), vid: 'cs_kyo5' },
    { vid: 'cs_kyo5', img: 'face_director', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'The Director signed every order. The quarantine. The gate lab. The last train.', who: 'KYOKO', credit: ['THE DIRECTOR', 'head of the ministry'], cpos: 'bl' },
    { vid: 'cs_kyo5', img: 'cs_k5_file', dur: 5.0, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'gate', text: 'There was a file on his desk. A schoolgirl\'s photo. One word stamped across it. Vessel.', who: 'KYOKO' },
    { vid: 'cs_kyo5', img: 'op_k_face', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'Your department is closed.', who: 'KYOKO' },
  ],
  ren5: [
    { vid: 'cs_ren5', img: 'cs_r5_tower', dur: 7, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.03, y1: 0.02, fx: 'tide', text: 'At midnight every screen in the city switched to the same channel. Every screen showed Mio.', who: 'REN' },
    { ...PAN('bg_r5_lobby', 8, 'Channel 9. The station went off the air the night the last train vanished. Nobody told the staff.', 'REN'), vid: 'cs_ren5' },
    { vid: 'cs_ren5', img: 'face_anchor', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'tide', text: 'The Anchorman has read the late news for thirty years. He never stopped smiling. He never went home.', who: 'REN', credit: ['THE ANCHORMAN', 'the last broadcast'], cpos: 'bl' },
    { vid: 'cs_ren5', img: 'cs_r5_mio', dur: 5.0, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'gate', text: 'They are not hiding her. They are using her. She is the signal.', who: 'REN' },
    { vid: 'cs_ren5', img: 'op_face', dur: 5.0, z0: 1.02, z1: 1.12, x0: 0, x1: 0.02, y0: 0.02, y1: -0.02, fx: 'face', text: 'Time to cut the feed.', who: 'REN' },
  ],
  ren2: [
    { vid: 'cs_ren2', img: 'cs_r2_street', dur: 7, z0: 1.16, z1: 1.03, x0: 0, x1: 0, y0: -0.04, y1: 0.02, fx: 'glow', text: 'The last train spat me out under Kagerou Street. The whole shotengai was burning.', who: 'REN' },
    { ...PAN('bg_r2_arcade', 8, 'Before the quake, every shop on this street paid Baron Shirogane.', 'REN'), vid: 'cs_ren2' },
    { vid: 'cs_ren2', img: 'face_baron', dur: 5, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'The night the ward split open, he made a deal with what came through.', who: 'REN', credit: ['BARON SHIROGANE', 'boss of the Neon Sprawl'], cpos: 'bl' },
    { vid: 'cs_ren2', img: 'cs_r2_tattoo', dur: 5, z0: 1.02, z1: 1.14, x0: -0.02, x1: 0.02, y0: 0.02, y1: -0.02, text: 'Now the serpent on his back is awake. And it feeds on souls.', who: 'REN' },
    { vid: 'cs_ren2', img: 'op_face', dur: 5, z0: 1.02, z1: 1.12, x0: 0, x1: 0.02, y0: 0.02, y1: -0.02, fx: 'face', text: 'Mio\'s ticket was punched at his station. He knows where she went.', who: 'REN' },
  ],
  ren3: [
    { vid: 'cs_ren3', img: 'cs_r3_sky', dur: 7, z0: 1.0, z1: 1.14, x0: 0, x1: 0, y0: 0.04, y1: -0.02, fx: 'glow', text: 'The serpent talked before it died. A rift. A monk. A girl asleep in red thread.', who: 'REN' },
    { ...PAN('bg_r3_express', 8, 'The expressway snapped in the quake. Now it points straight at the tear in the sky.', 'REN'), vid: 'cs_ren3' },
    { vid: 'cs_ren3', img: 'face_abbot', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'The Abbot thinks the ward is his temple, and the rift is his god.', who: 'REN', credit: ['THE ABBOT', 'keeper of the rift'], cpos: 'bl' },
    { vid: 'cs_ren3', img: 'cs_r3_mio', dur: 5.0, z0: 1.02, z1: 1.16, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'gate', text: 'He needs a key to open it all the way. He chose Mio.', who: 'REN' },
    { vid: 'cs_ren3', img: 'op_eyes', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'Last stop. I\'m bringing her home.', who: 'REN' },
  ],
  kyo2: [
    { vid: 'cs_kyo2', img: 'cs_k2_file', dur: 7, z0: 1.04, z1: 1.16, x0: -0.02, x1: 0.02, y0: 0.02, y1: 0, fx: 'photo', text: 'The Matron carried a Ministry pass. Clearance zero. Project name: GATE.', who: 'KYOKO' },
    { ...PAN('bg_k2_camp', 8, 'The army\'s quarantine camp. Our own people. Silent for three days.', 'KYOKO'), vid: 'cs_kyo2' },
    { vid: 'cs_kyo2', img: 'face_kagami', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'Dr. Kagami. The Ministry paid him to build a door to the other side.', who: 'KYOKO', credit: ['DR. KAGAMI', 'head of the Gate Project'], cpos: 'bl' },
    { vid: 'cs_kyo2', img: 'cs_k2_gate', dur: 5.0, z0: 1.02, z1: 1.14, x0: 0, x1: 0, y0: 0.02, y1: -0.02, fx: 'gate', text: 'The quake didn\'t open the ward. His mirror did. The soldiers were his first test.', who: 'KYOKO' },
    { vid: 'cs_kyo2', img: 'op_k_face', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'face', text: 'Ministry rules. No witnesses. Starting with him.', who: 'KYOKO' },
  ],
  kyo3: [
    { vid: 'cs_kyo3', img: 'cs_k3_path', dur: 7, z0: 1.0, z1: 1.14, x0: 0, x1: 0, y0: 0.04, y1: -0.02, fx: 'glow', text: 'Every page of Kagami\'s notes ends at the same place. The Thousand Gates.', who: 'KYOKO' },
    { vid: 'cs_kyo3', img: 'cs_k3_stone', dur: 8, z0: 1.14, z1: 1.02, x0: 0.02, x1: -0.02, y0: 0, y1: 0.02, fx: 'gate', text: 'My family sealed the first gate under that stone a thousand years ago. It\'s cracking.', who: 'KYOKO' },
    { vid: 'cs_kyo3', img: 'face_fox', dur: 5.0, z0: 1.04, z1: 1.14, x0: 0.02, x1: -0.02, y0: 0, y1: 0, fx: 'glow', text: 'Its guardian has stopped guarding. She wants the gates open.', who: 'KYOKO', credit: ['THE FOX PRIESTESS', 'guardian of the thousand gates'], cpos: 'bl' },
    { ...PAN('bg_k3_torii', 5.0, 'One seal left to hold.', 'KYOKO'), vid: 'cs_kyo3' },
    { vid: 'cs_kyo3', img: 'op_k_tanto', dur: 5.0, z0: 1.12, z1: 1.02, x0: 0.04, x1: -0.02, y0: 0, y1: 0, fx: 'streaks', text: 'Then I\'ll hold it myself.', who: 'KYOKO' },
  ],
};
export const csLen = (k: string) => (STAGE_CS[k] || []).reduce((a, s) => a + s.dur, 0);
// v35 (Philip 5 Dec: animated endings made with MAGI-2): a shot with vid plays video/<vid>.mp4 (muted, the OVA score keeps playing),
// in step with the cutscene clock across every shot that shares the clip; until the clip can play, the shot's still is shown instead
const VIDS: Record<string, HTMLVideoElement> = {};
function vidFor(n: string) {
  let v = VIDS[n];
  if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.src = (((window as any).__VIDEO_BASE as string | undefined) ?? 'video/') + n + '.mp4'; VIDS[n] = v; try { v.load(); } catch { /* */ } }
  return v;
}
export function preloadVids(k: string) { for (const s of STAGE_CS[k] || []) if (s.vid) vidFor(s.vid); }
export function stopVids() { for (const n in VIDS) { const v = VIDS[n]; if (!v.paused) v.pause(); } }
function vidTime(s: Shot, t: number) { let acc = 0; for (const o of SHOTS) { if (o.vid === s.vid) return t - acc; acc += o.dur; } return 0; }
function drawVid(c: CanvasRenderingContext2D, s: Shot, t: number) {
  const v = vidFor(s.vid as string); if (v.readyState < 2 || !v.videoWidth || v.error) return false;
  const vt = Math.max(0, vidTime(s, t)), d = v.duration || 0;
  if (d && vt < d - 0.08) { if (Math.abs(v.currentTime - vt) > 0.5) { try { v.currentTime = vt; } catch { /* */ } } if (v.paused) v.play().catch(() => { /* */ }); }
  else if (!v.paused) v.pause();
  const sc = Math.max(W / v.videoWidth, H / v.videoHeight), iw = v.videoWidth * sc, ih = v.videoHeight * sc;
  c.drawImage(v, (W - iw) / 2, (H - ih) / 2, iw, ih); return true;
}
export function drawStageCs(c: CanvasRenderingContext2D, k: string, t: number) { const keep = SHOTS; SHOTS = STAGE_CS[k] || keep; try { drawIntro(c, t); } finally { SHOTS = keep; } }
export let SHOTS = SHOTS_REN; let subtitle = 'L A S T   T R A I N   T O   K U R O Z A K I';
export function setIntro(id: 'ren' | 'kyoko') { SHOTS = id === 'kyoko' ? SHOTS_KYO : SHOTS_REN; subtitle = id === 'kyoko' ? 'Q U A R A N T I N E   L I N E' : 'L A S T   T R A I N   T O   K U R O Z A K I'; }
export const introLen = () => SHOTS.reduce((a, s) => a + s.dur, 0);
export function shotAt(t: number) { let acc = 0, k = 0; while (k < SHOTS.length - 1 && t > acc + SHOTS[k].dur) { acc += SHOTS[k].dur; k++; } return SHOTS[k]; }

export function drawIntro(c: CanvasRenderingContext2D, t: number) {
  let acc = 0, k = 0; while (k < SHOTS.length - 1 && t > acc + SHOTS[k].dur) { acc += SHOTS[k].dur; k++; }
  const s = SHOTS[k], lt = Math.min(1, (t - acc) / s.dur);
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  drawShot(c, s, lt, t);
  // cross dissolve into the next shot over the last 0.35 s
  const left = s.dur - (t - acc);
  if (left < 0.35 && k < SHOTS.length - 1 && SHOTS[k + 1].fx !== 'title') { c.globalAlpha = 1 - left / 0.35; drawShot(c, SHOTS[k + 1], 0, t); c.globalAlpha = 1; }
  // fade in from black at the start
  if (t < 0.8) { c.fillStyle = `rgba(0,0,0,${1 - t / 0.8})`; c.fillRect(0, 0, W, H); }
  // letterbox
  if (!(s.vid && !s.text)) { c.fillStyle = '#000'; c.fillRect(0, 0, W, 52); c.fillRect(0, H - 62, W, 62); }
  // subtitles, OVA style
  const sub = left < 0.35 && k < SHOTS.length - 1 ? '' : s.text;
  if (sub) {
    const a = Math.min(1, (t - acc) * 3, left * 3);
    c.globalAlpha = a; c.textAlign = 'center'; c.font = s.who ? 'italic 600 22px Georgia, serif' : '700 22px Oswald, sans-serif';
    c.lineWidth = 5; c.strokeStyle = '#000'; c.fillStyle = s.who ? '#f4f0e0' : '#ffd23a';
    // long lines break in two, both inside the lower letterbox band
    const lines: string[] = []; if (c.measureText(sub).width > W - 80) { const ws = sub.split(' '); let a2 = ''; for (const w of ws) { if (c.measureText(a2 + ' ' + w).width > (W - 80) * 0.55 && a2 && !lines.length) { lines.push(a2); a2 = w; } else a2 = a2 ? a2 + ' ' + w : w; } lines.push(a2); } else lines.push(sub);
    lines.forEach((ln, i) => { const yy = H - 24 - (lines.length - 1 - i) * 24 + (lines.length > 1 ? 4 : 0); c.strokeText(ln, W / 2, yy); c.fillText(ln, W / 2, yy); }); c.globalAlpha = 1;
  }
  // staff-roll style credit, fading in after the cut and out before the next
  if (s.credit) {
    const lt2 = t - acc, a = Math.max(0, Math.min(1, (lt2 - 0.5) * 2, (left - 0.5) * 2)); const [big, small] = s.credit;
    const pos = s.cpos || 'br', cx = pos === 'c' ? W / 2 : pos.endsWith('l') ? 70 : W - 70, cy = pos === 'c' ? H / 2 - 10 : pos.startsWith('t') ? 120 : H - 120;
    c.save(); c.globalAlpha = a; c.textAlign = pos === 'c' ? 'center' : pos.endsWith('l') ? 'left' : 'right'; c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 8;
    const smallFirst = big === 'and';
    c.font = 'italic 400 15px Georgia, serif'; c.fillStyle = '#e8e0d0'; if (small || smallFirst) c.fillText(smallFirst ? big : small, cx, smallFirst ? cy - 26 : cy + 26);
    c.font = '700 26px Oswald, sans-serif'; c.fillStyle = '#ffffff'; const txt = smallFirst ? small : big; const sp = 6;
    // spaced capitals, drawn letter by letter
    let w = 0; for (const ch of txt) w += c.measureText(ch).width + sp; w -= sp;
    let x = c.textAlign === 'center' ? cx - w / 2 : c.textAlign === 'right' ? cx - w : cx; c.textAlign = 'left';
    for (const ch of txt) { c.fillText(ch, x, cy); x += c.measureText(ch).width + sp; }
    c.restore();
  }
  c.textAlign = 'right'; c.font = '700 13px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillText('PRESS START TO SKIP', W - 16, 34); c.textAlign = 'left';
}
function drawShot(c: CanvasRenderingContext2D, s: Shot, lt: number, t: number) {
  const im = IMG[s.img]; const e = lt < 0.5 ? 2 * lt * lt : 1 - Math.pow(-2 * lt + 2, 2) / 2;
  if (s.vid && drawVid(c, s, t)) return;
  const z = s.z0 + (s.z1 - s.z0) * e, ox = (s.x0 + (s.x1 - s.x0) * e) * W, oy = (s.y0 + (s.y1 - s.y0) * e) * H;
  c.save(); c.translate(W / 2 + ox, H / 2 + oy); c.scale(z, z);
  let iw = W, ih = H;
  if (im && im.naturalWidth) { const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight); iw = im.naturalWidth * sc; ih = im.naturalHeight * sc; c.drawImage(im, -iw / 2, -ih / 2, iw, ih); }
  else { c.fillStyle = '#101028'; c.fillRect(-W / 2, -H / 2, W, H); }
  c.restore();
  c.save(); c.globalCompositeOperation = 'lighter';
  if (s.fx === 'lamps') {
    // the pop-up headlights stutter on (two blinks), then blaze: hot white cores, a big bloom, a long blue lens flare
    const a = lt - 0.2, blink = a > 0 && a < 0.12 ? (Math.floor(a * 50) % 2 ? 0.25 : 0.9) : 0;
    const on = a >= 0.12 ? Math.min(1, 0.6 + (a - 0.12) * 6) : blink; const fl = on * (0.92 + 0.08 * Math.sin(t * 30));
    const snap = a >= 0.12 && a < 0.3 ? 1 - (a - 0.12) / 0.18 : 0;
    // placed on the picture's headlights, following the slow zoom
    for (const x of [0.32, 0.68]) { const X = W / 2 + ox + (x - 0.5) * iw * z, Y = H / 2 + oy + (0.55 - 0.5) * ih * z, R = 260 * on + 1;
      const g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(255,255,255,${fl})`); g.addColorStop(0.08, `rgba(235,245,255,${0.95 * fl})`); g.addColorStop(0.25, `rgba(140,180,255,${0.5 * fl})`); g.addColorStop(1, 'rgba(60,90,255,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2);
      // the lamp face itself, burnt out to white
      c.fillStyle = `rgba(255,255,255,${0.9 * fl})`; c.beginPath(); c.ellipse(X, Y, 34 * z, 14 * z, 0, 0, 7); c.fill();
      // anamorphic streak right across the frame
      const sg = c.createLinearGradient(X - W * 0.7, 0, X + W * 0.7, 0); sg.addColorStop(0, 'rgba(80,140,255,0)'); sg.addColorStop(0.5, `rgba(170,210,255,${0.75 * fl})`); sg.addColorStop(1, 'rgba(80,140,255,0)');
      c.fillStyle = sg; c.fillRect(X - W * 0.7, Y - 3, W * 1.4, 6); c.fillStyle = `rgba(120,170,255,${0.25 * fl})`; c.fillRect(X - W * 0.5, Y - 9, W, 18); }
    // the moment they catch: the whole garage flashes blue-white
    if (snap > 0) { c.fillStyle = `rgba(200,220,255,${0.45 * snap})`; c.fillRect(0, 0, W, H); }
    if (on > 0) { const bg = c.createLinearGradient(0, H * 0.4, 0, H); bg.addColorStop(0, 'rgba(120,160,255,0)'); bg.addColorStop(1, `rgba(120,160,255,${0.18 * on})`); c.fillStyle = bg; c.fillRect(0, 0, W, H); }
  }
  if (s.fx === 'streaks' || s.fx === 'face') {
    // street lamps sliding past: bands of light across the windscreen / face
    for (let i = 0; i < 3; i++) { const ph = ((t * (s.fx === 'face' ? 0.55 : 0.9) + i / 3) % 1); const x = W * 1.4 - ph * W * 1.8;
      const g = c.createLinearGradient(x - 140, 0, x + 140, 0); const col = i % 2 ? '120,170,255' : '255,170,90';
      g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${s.fx === 'face' ? 0.32 : 0.22})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - 140, 0, 280, H); }
  }
  if (s.fx === 'rain' || s.fx === 'gate') {
    // rain slanting across the lens
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(200,220,255,0.22)'; c.lineWidth = 1;
    for (let i = 0; i < 90; i++) { const sx = ((i * 97.3 + t * 900) % (W + 200)) - 100, sy = ((i * 53.1 + t * 1500 + i * i) % (H + 100)) - 50; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 8, sy + 26); c.stroke(); }
    c.globalCompositeOperation = 'lighter';
  }
  if (s.fx === 'gate') { const g = c.createRadialGradient(W * 0.5, H * 0.6, 0, W * 0.5, H * 0.6, 380); g.addColorStop(0, `rgba(255,30,40,${0.22 + 0.12 * Math.sin(t * 2.4)})`); g.addColorStop(1, 'rgba(255,30,40,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (s.fx === 'photo') { // a passing street lamp across the photo, slower
    const ph = (t * 0.35) % 1, x = W * 1.4 - ph * W * 1.8; const g = c.createLinearGradient(x - 200, 0, x + 200, 0); g.addColorStop(0, 'rgba(255,190,120,0)'); g.addColorStop(0.5, 'rgba(255,190,120,0.2)'); g.addColorStop(1, 'rgba(255,190,120,0)'); c.fillStyle = g; c.fillRect(x - 200, 0, 400, H); }
  if (s.fx === 'title') {
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#050206'; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, 420); g.addColorStop(0, `rgba(170,10,30,${0.55 + 0.1 * Math.sin(t * 3)})`); g.addColorStop(1, 'rgba(20,0,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // the title slams in, light runs along it
    const k = Math.min(1, lt * 5), sc = 1.5 - 0.5 * (1 - Math.pow(1 - k, 3)), fl = lt < 0.08 ? 1 - lt / 0.08 : 0;
    c.save(); c.translate(W / 2, H / 2 - 10); c.scale(sc, sc); c.textAlign = 'center'; c.font = 'italic 900 92px Oswald, sans-serif';
    c.globalAlpha = k; c.fillStyle = 'rgba(0,200,255,0.55)'; c.fillText('NEON WARD', -4, 0); c.fillStyle = 'rgba(255,20,60,0.7)'; c.fillText('NEON WARD', 4, 0);
    // a glint runs along the letters
    const sx = -420 + ((lt * 1.2) % 1) * 840; const lg = c.createLinearGradient(-300, 0, 300, 0); const u = Math.max(0.01, Math.min(0.99, (sx + 300) / 600));
    lg.addColorStop(0, '#d8d0f0'); lg.addColorStop(Math.max(0, u - 0.08), '#d8d0f0'); lg.addColorStop(u, '#ffffff'); lg.addColorStop(Math.min(1, u + 0.08), '#d8d0f0'); lg.addColorStop(1, '#d8d0f0');
    c.fillStyle = lg; c.fillText('NEON WARD', 0, 0);
    c.globalAlpha = Math.max(0, Math.min(1, (lt - 0.3) * 3)); c.font = '700 20px Oswald, sans-serif'; c.fillStyle = '#ff3a50'; c.fillText(subtitle, 0, 46);
    c.restore();
    if (fl > 0) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(0, 0, W, H); }
    c.globalCompositeOperation = 'lighter';
  }
  if (s.fx === 'tide') { const g = c.createRadialGradient(W * 0.62, H * 0.5, 0, W * 0.62, H * 0.5, 420); g.addColorStop(0, `rgba(60,200,255,${0.16 + 0.08 * Math.sin(t * 2.2)})`); g.addColorStop(1, 'rgba(60,200,255,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
  if (s.fx === 'glow') { const g = c.createRadialGradient(W * 0.6, H * 0.52, 0, W * 0.6, H * 0.52, 360); g.addColorStop(0, `rgba(255,30,40,${0.25 + 0.1 * Math.sin(t * 3)})`); g.addColorStop(1, 'rgba(255,30,40,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (s.fx === 'tape') { const g = c.createRadialGradient(W * 0.75, H * 0.6, 0, W * 0.75, H * 0.6, 320); g.addColorStop(0, `rgba(255,30,40,${0.18 + 0.12 * Math.abs(Math.sin(t * 6))})`); g.addColorStop(1, 'rgba(255,30,40,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const b = Math.sin(t * 10) > 0; c.fillStyle = b ? 'rgba(255,40,40,0.12)' : 'rgba(60,80,255,0.12)'; c.fillRect(0, 0, W * 0.4, H); }
  c.restore();
  // film grain + slight warm wash (cel feel)
  c.fillStyle = 'rgba(255,255,255,0.025)'; for (let i = 0; i < 60; i++) c.fillRect(Math.random() * W, Math.random() * H, 2, 2);
}
