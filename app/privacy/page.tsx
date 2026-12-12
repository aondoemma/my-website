import Legal from "../legal";

const h2 = { fontSize: "1.2rem", margin: "28px 0 8px" } as const;

export const metadata = { title: "Privacy Policy · Inkwell" };

export default function Privacy() {
  return (
    <Legal title="Privacy Policy" updated="December 12, 2026">
      <p>
        This policy explains what information Inkwell collects, why we collect it, and who else
        handles it. We try to collect as little as we can.
      </p>

      <h2 style={h2}>What we collect</h2>
      <ul>
        <li>
          <strong>Account details:</strong> your email address and password. Passwords are stored
          in scrambled form by our sign-in provider, and we cannot read them.
        </li>
        <li>
          <strong>Usage and plan:</strong> how many messages you send each day, so we can apply
          daily limits, and which plan you are on.
        </li>
        <li>
          <strong>Your messages and photos:</strong> these are sent through our server only to get
          a reply. We do not save them on our servers.
        </li>
        <li>
          <strong>Basic technical data:</strong> such as IP address and device type, kept in the
          ordinary logs of our hosting provider.
        </li>
      </ul>

      <h2 style={h2}>Where your chats are kept</h2>
      <p>
        Your chat history is stored on your own device, in your browser’s storage. Deleting a chat
        removes it from your device. Clearing your browser data removes all of them. Signing out
        does not delete chats stored on that device.
      </p>

      <h2 style={h2}>Who else handles your data</h2>
      <ul>
        <li>
          <strong>Google (Gemini):</strong> your messages and photos are sent to Google to
          generate replies. Google handles that content under its own terms and privacy policy,
          which may allow it to keep or review submitted content. Please do not share sensitive
          information such as passwords or ID numbers in your chats.
        </li>
        <li>
          <strong>Supabase:</strong> stores your account and your daily usage counts.
        </li>
        <li>
          <strong>Vercel:</strong> hosts the app.
        </li>
        <li>
          <strong>Voice input:</strong> if you tap the microphone, your browser (for example
          Chrome) may send your speech to its own speech service to turn it into text. We do not
          receive or store your audio.
        </li>
        <li>
          <strong>Payments:</strong> paid plans are not available yet. When they are, card
          payments will be handled by a payment provider, and we will not see or store your full
          card details.
        </li>
      </ul>

      <h2 style={h2}>Cookies and browser storage</h2>
      <p>
        We use browser storage to keep you signed in and to save your chats. We do not use
        advertising or tracking cookies.
      </p>

      <h2 style={h2}>Your choices</h2>
      <p>
        You can delete your chats in the app at any time. To ask for a copy of your account data,
        or to have your account and data deleted, email us at the address below.
      </p>

      <h2 style={h2}>Children</h2>
      <p>Inkwell is not meant for children under 13, and we do not knowingly collect their data.</p>

      <h2 style={h2}>Changes</h2>
      <p>
        If we change this policy, we will update the date at the top of this page.
      </p>

      <h2 style={h2}>Contact</h2>
      <p>Questions or requests: YOUR_EMAIL_HERE</p>
    </Legal>
  );
}