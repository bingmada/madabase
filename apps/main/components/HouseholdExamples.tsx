const scenarios = {
  "connected-home-buying-order": {
    title: "A doorbell works on the bench and fails at the door",
    lead: "Consider a two-story house with the router upstairs, a brick entryway, one Ethernet run to the hall and a phone that shows two bars at the porch. The shopping list starts empty.",
    steps: [
      [
        "Where does it fail?",
        "Check a real conversation and how quickly live view starts at both locations under comparable conditions. Keep the door closed for the second trial. A phone at the doorstep helps screen locations, but the doorbell’s own radio and orientation can differ.",
      ],
      [
        "Use the cable you own",
        "If performance drops at the door, try a compatible access point on the hall Ethernet run before adding a second wireless hop. Put it in the open. If the router still handles routing, follow the system’s access point instructions.",
      ],
      [
        "Separate video from entry",
        "Once live view works, find a recorded test event on a second authorized account. Confirm who owns the subscription, where clips go and what still works locally. If only playback fails, another Wi-Fi node is unlikely to help.",
      ],
    ],
    links: [
      [
        "Plan the wired route",
        "https://network.madabase.com/guides/deco-be63-ethernet-backhaul-setup",
      ],
      ["Price recording history", "https://smarthome.madabase.com/#workbench"],
    ],
  },
  "home-office-network-and-ergonomics": {
    title: "Two screens and a laptop on a 48-inch top",
    lead: "Two displays measuring 23.5 inches across take 47 inches side by side. A one-inch gap uses the last inch. There is no space left along that line for a laptop on a stand.",
    steps: [
      [
        "Draw the plan",
        "A 55-inch top adds seven inches. A laptop that needs twelve still falls five inches short. Try an approved vertical stand and closed-display configuration, or put one display in portrait if the stand and software support it.",
      ],
      [
        "Prove the signal",
        "Before paying for a wider top, confirm the laptop can extend to both screens at the required refresh rate. If it can drive only one external screen, lay out the open laptop and one monitor instead.",
      ],
      [
        "Run one meeting",
        "Tape the footprints, then try your usual chair position with the camera centered over the screen you address. If a shared white slide reflects in your glasses, move the light and retry before replacing the webcam.",
      ],
    ],
    links: [
      ["Measure another layout", "https://homeoffice.madabase.com/#workbench"],
      ["Check the dock", "https://homeoffice.madabase.com/compatibility/docks"],
      [
        "Run the glare test",
        "https://homeoffice.madabase.com/guides/key-light-for-glasses-glare-placement",
      ],
    ],
  },
  "household-tech-subscription-checklist": {
    title: "When a cheaper camera becomes the costlier pair",
    lead: "Illustrative quotes for two cameras, in US dollars. A pair at $80 each needs a $6 monthly plan per camera to keep the recordings you want. A second pair costs $130 each plus a $40 storage base and has no recurring charge for that task.",
    steps: [
      [
        "One year",
        "The first pair costs $160 + 12 × $12 = $304. The second costs $300 upfront. At month eleven the first still costs less. In month twelve the order flips.",
      ],
      [
        "Change a single term",
        "If $6 instead covers the whole household, the first pair costs $232 after one year. The crossover moves to month 24. Ask whether the quote covers a camera, an address or an account.",
      ],
      [
        "Check what remains",
        "Verify recording length, export access and whether clips survive theft of the camera or loss of the storage base. Exclude plans that miss the required feature, then compare tax, replacement storage and actual renewal prices.",
      ],
    ],
    links: [
      [
        "Compare doorbell storage",
        "https://smarthome.madabase.com/guides/video-doorbell-battery-storage-subscription-guide",
      ],
      [
        "Check baby monitor plan limits",
        "https://baby.madabase.com/guides/baby-monitor-subscription-and-privacy-checklist",
      ],
    ],
  },
};
export function HouseholdExample({ slug }: { slug: string }) {
  const example = scenarios[slug as keyof typeof scenarios];
  if (!example) return null;
  return (
    <section className="mb-story" aria-labelledby="house-case">
      <span className="mb-tag">Worked example · Dec 26, 2026</span>
      <h2 id="house-case">{example.title}</h2>
      <p>{example.lead}</p>
      <ol>
        {example.steps.map(([name, body], i) => (
          <li key={name}>
            <span aria-hidden="true">0{i + 1}</span>
            <div>
              <h3>{name}</h3>
              <p>{body}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mb-paths">
        {example.links.map(([label, href]) => (
          <a key={href} href={href}>
            {label} →
          </a>
        ))}
      </div>
    </section>
  );
}
