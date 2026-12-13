/* ═══════════════════════════════════════════════════════════════════════════
   SOUND SETTINGS: the only file you need to change for the invitation's sounds
   ═══════════════════════════════════════════════════════════════════════════

   HOW TO USE YOUR OWN SOUND
     1. Put your sound file (MP3 is best) in this same "sounds" folder.
     2. Below, type its exact file name between the quotes after   file:
        for example   file: 'my-nasheed.mp3',
     3. Save this file and refresh the invitation.

   THE SETTINGS FOR EACH SOUND
     file    the file name in this folder. Use '' (two quotes, nothing between) for no sound.
     volume  how loud: 0 is silent, 0.5 is half, 1 is full.
     loop    true = repeats until the guest leaves (meant for the music); false = plays once.
     fadeIn  seconds the sound takes to rise gently to full volume (0 = straight away).

   FOR THE MUSIC ONLY
     startAt      seconds into the file where it begins (and where each repeat begins again).
     startVolume  how quiet it is as the heart starts to form (0 to 1). From there it grows louder at an
                  even pace, reaching its   volume   as the invitation card comes to the front.

   GOOD TO KNOW
     • Keep the quotes, commas and curly brackets exactly where they are. Only change
       what's between the quotes, or the numbers.
     • File names must match exactly, including capital letters and ".mp3".
     • If a file is missing or misspelled, that moment is simply silent; nothing breaks.
     • Every sound is loaded as soon as the invitation opens, so it plays instantly.
     • The guest's mute button in the corner silences all of them.
*/

window.SOUND_SETTINGS = {

  // 1. The guest taps "Tap to open your invitation"
  tap:        { file: '',  /* muted for now; was 'tap.mp3' */          volume: 0.8 },

  // 2. The two shooting stars draw the heart (about 3 seconds)
  heartDraw:  { file: '',  /* muted for now; was 'heart-draw.mp3' */   volume: 0.7 },

  // 3. The heart fills with light, glowing brighter and brighter (about 3 seconds)
  heartGlow:  { file: '',  /* muted for now; was 'heart-glow.mp3' */   volume: 0.8 },

  // 4. The heart bursts into sparkles and butterflies of light
  heartBurst: { file: '',  /* muted for now; was 'heart-burst.mp3' */  volume: 0.8 },

  // 5. The wax seal on the envelope breaks
  sealBreak:  { file: '',  /* muted for now; was 'seal-break.mp3' */   volume: 0.8 },

  // 6. The music: begins quietly as the heart starts to form, grows steadily louder through the heart and the envelope,
  //    and is at its full volume (and the only sound) once the invitation card is in front; then it plays on, repeating
  music:      { file: 'background-nasheed.mp3', volume: 1, startVolume: 0.05, startAt: 17, loop: true },

};
