Antor & Nishat
Draft 06 — Refined Royal Edition

Extract the entire ZIP, then open index.html in your browser. To host the invitation, upload this folder's contents together to any static web host.

The general invitation opens at index.html. For a personalized invitation, append ?guest=Mr.%20Rahman to the page address. English and Bangla names are supported. An empty name opens the general invitation.

The wedding is on 4 January 2027 at 7:00 PM in Dhaka. The date, family names and recording are configured in js/config.js. The gate stays closed until the guest taps the bilingual opening prompt. That same native click starts the bundled recording with sound enabled and launches the original entrance animation. If audio fails, subsequent eligible gestures or the sound button can retry. Device/browser sound restrictions may still apply.

The invitation, typography, artwork and audio are available offline. The directions button and verse reference open external websites. The original optional PDF setting is available in js/config.js.

Design references for the gate
Archnet, Mughal architecture and the Red Fort's cusped arches
https://next.archnet.org/collections/2349

The Metropolitan Museum of Art, Pair of Carved Doors, object 35.127a, b
https://www.metmuseum.org/art/collection/search/449029

Audio fix: independent audio initialization, trusted input capture, and visible Play sound fallback. Playback failures are logged as [Wedding audio] in the browser console. Test after fully extracting the ZIP; do not preview index.html from inside the ZIP.

Final adjustment: audio also retries during touch swipes and trackpad scrolling. These gestures may not unlock playback in every browser. A direct tap/click or the sound button remains the fallback. Only the gate initials use upright serif type.

Tap-to-enter edition: the entire gate is a native button, including keyboard activation. With reduced motion enabled, the gate reveals the invitation immediately after the tap. The artwork and all other invitation sections are unchanged.
