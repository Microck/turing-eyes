import { MODEL_REPOS } from "../data/benchmarks";
import { BayerPlate } from "./BayerPageGraphics";
import { FlowArrow } from "./Icons";
import { Dossier, DossierEntry, ExternalLink, FactStrip, PageHero, SiteLayout, SpecRows } from "./SiteLayout";

const FACTS = [
  ["0 bytes", "Post text or scan results sent automatically"],
  ["100 in RAM", "Recent inputs kept in memory only, cleared after 15 minutes of inactivity or on pause"],
  ["480 records", "Local timestamps, scores, and verdicts with no text, URLs, or authors"],
  ["2.90 GB", "Model files fetched once from Hugging Face without cookies"],
] as const;

type Step = readonly [name: string, detail: string];

const LANES: { title: string; when: string; device: Step[]; sent?: string; servers?: Step[] }[] = [
  {
    title: "Scanning",
    when: "Automatic when enabled",
    device: [
      ["Visible posts", "At least 50 words"],
      ["Local WebGPU", "Scored on your GPU"],
      ["Your cache", "100 in RAM, 480 score records"],
    ],
  },
  {
    title: "Wrong-verdict report",
    when: "Only if you send one",
    device: [
      ["Thumbs-down", "Open report"],
      ["Redact and edit", "Review the text"],
      ["Send report", "Optional submit"],
    ],
    sent: "The text you reviewed and its result",
    servers: [["Cloudflare and Neon", "Kept for up to 12 months"]],
  },
  {
    title: "Heimdall Eyes",
    when: "Optional paid plan, coming soon",
    device: [["Check a video", "Started manually"]],
    sent: "YouTube video ID and license key only",
    servers: [
      ["Cloudflare, Neon, and Modal", "Run the check"],
      ["SaveNow", "Converts the audio"],
      ["Polar", "Handles payment"],
    ],
  },
];

function DataBoundary() {
  return (
    <figure className="boundary" aria-label="What stays on your device and what can leave it">
      <p className="boundary-sides" aria-hidden="true">
        <span>Your device</span>
        <span>Servers</span>
      </p>
      <ol>
        {LANES.map(({ title, when, device, sent, servers }) => (
          <li key={title} className={`lane${servers ? "" : " lane--closed"}`}>
            <div className="lane-name">
              <strong>{title}</strong>
              <span>{when}</span>
            </div>
            <ol className="lane-steps">
              {device.map(([name, detail], i) => (
                <li key={name} className="step">
                  {i > 0 && <FlowArrow />}
                  <strong>{name}</strong>
                  <span>{detail}</span>
                </li>
              ))}
            </ol>
            <div className="lane-servers">
              {servers ? (
                <>
                  <p className="lane-sent">
                    <FlowArrow />
                    {sent}
                  </p>
                  <dl>
                    {servers.map(([name, detail]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{detail}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : (
                <p className="lane-nothing">
                  <strong>0 bytes</strong> sent automatically
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function PrivacyPage() {
  return (
    <SiteLayout route="privacy">
      <PageHero
        title="Privacy policy"
        plate={<BayerPlate plate="seraph" className="seraph" />}
        after={<FactStrip label="Privacy summary" facts={FACTS} />}
      >
        <p className="lead">
          Posts stay on your device unless you submit a report. Optional video checks send the video ID and your license key.
        </p>
      </PageHero>

      <Dossier>
        <DossierEntry title="What stays and what can leave" wide>
          <DataBoundary />
        </DossierEntry>

        <DossierEntry title="What the extension reads" fold>
          <SpecRows
            rows={[
              ["Feeds", "Visible posts and comments on the supported sites you choose, while scanning is on."],
              [
                "Collapsed X posts",
                "The full text already loaded for that post, without requesting it from a server.",
              ],
              ["Profile pages", "On supported profiles, the posts it scans, which it summarizes."],
              ["Page layout", "Where each post sits, so that a badge lands next to the right one."],
              [
                "Selections",
                "The text you select, when the right-click option is on and you choose the check command. Temporary access to that tab displays the result.",
              ],
              ["Off switches", "You can turn off individual sites or all automatic scans in the popup."],
            ]}
          />
        </DossierEntry>

        <DossierEntry title="What stays on your device" fold>
          <SpecRows
            rows={[
              [
                "In memory",
                "Up to 100 recent inputs and results, to avoid repeating scans. They clear when you turn scanning off or after 15 minutes without a request.",
              ],
              [
                "On disk",
                "Your preferences and up to 480 recent scan records. Each record holds a timestamp, scores, and a verdict.",
              ],
              ["Never on disk", "Post text, selections, page addresses, or author names."],
              [
                "Older records",
                "The dashboard shows the last 24 hours. Older entries are removed when a new result is logged, so they can remain on disk between scans.",
              ],
              ["Session status", "Temporary loading and scan status, kept for the current browser session."],
            ]}
          />
        </DossierEntry>

        <DossierEntry title="Wrong-verdict reports" fold>
          <p>
            Reports are optional. The extension sends nothing until you click the thumbs-down icon in a result, see
            the text that will be sent, and choose <strong>Send report</strong>.
          </p>
          <SpecRows
            rows={[
              [
                "Redaction",
                <>
                  The @handles, web links, and email addresses it recognizes are removed first. This can miss some
                  personal details, so check the text and choose <strong>Edit</strong> to remove anything else.
                </>,
              ],
              ["Text sent", "The text as you reviewed or edited it."],
              [
                "Result sent",
                "The verdict, its scores, the cutoff, your custom threshold if you set one, and the number of sections scanned.",
              ],
              [
                "Reasons sent",
                "The reasons you selected, including what you think the verdict should have been.",
              ],
              [
                "Context sent",
                "The name of the platform, or a note that the text was a selection, and the model and extension versions.",
              ],
              [
                "Never sent",
                "Your account handle, the page address, the author's name, or cookies. The name of a person can still appear if it is part of the text.",
              ],
              [
                "Stored",
                "The report, a hash of its text, its word count, when it was first and last sent, and how many times the same text was reported.",
              ],
              [
                "Use and retention",
                "Reports are used to evaluate and improve future Turing models, including calibration and training. They are kept for up to 12 months.",
              ],
              [
                "IP address",
                "Used briefly to limit how many reports can be sent, and not stored with them.",
              ],
              ["Hosting", "The Turing Eyes API runs on Cloudflare and stores reports in a Neon database."],
              ["Hide", "This button, in the same panel, hides the badge on that post and sends nothing."],
            ]}
          />
        </DossierEntry>

        <DossierEntry title="Model downloads" fold>
          <SpecRows
            rows={[
              [
                "Files",
                <>
                  2.90 GB of <ExternalLink href={MODEL_REPOS.te4bInt4}>model files from Hugging Face</ExternalLink>,
                  fetched when you start the download. Missing files may be requested again after an interruption.
                </>,
              ],
              [
                "Permission",
                <>
                  <code>unlimitedStorage</code> is used solely to cache these model weights in browser storage
                  (Cache API) without quota eviction.
                </>,
              ],
              [
                "Sent to the host",
                "Ordinary network information, such as your IP address and the requested file name. Requests omit account cookies and scanned text.",
              ],
              [
                "Host policy",
                <ExternalLink href="https://huggingface.co/privacy">Hugging Face's privacy policy</ExternalLink>,
              ],
              [
                "Removal",
                <>
                  Choose <strong>Settings</strong> and then <strong>Clear cached model</strong> to remove the files and
                  stop scanning. Uninstalling removes the extension, its preferences, and its scan log.
                </>,
              ],
            ]}
          />
        </DossierEntry>

        <DossierEntry title="Heimdall Eyes video checks" fold>
          <p>
            Heimdall Eyes is an optional paid plan that is launching soon. It never sends post text, your browsing
            history, or anything else from the page.
          </p>
          <SpecRows
            rows={[
              ["Sent", "The YouTube video ID and your license key, when you check a video."],
              [
                "Processing",
                "Our servers fetch the video's audio through a conversion service, transcribe it, and score the transcript on a GPU.",
              ],
              [
                "Stored per video",
                "The transcript and the result, so the next person who checks the same video gets the answer straight away. These records describe public videos and are not linked to you.",
              ],
              [
                "Stored per plan",
                "How many new videos the subscription has checked in the current billing period, so the monthly limit can be applied.",
              ],
              ["License key", "A hash of it is kept alongside its subscription ID for up to 24 hours."],
              ["IP address", "Used to slow down repeated failed attempts, and not stored."],
              ["Providers", "The service runs on Cloudflare, Neon, and Modal, and SaveNow converts the audio."],
              [
                "Payment",
                <>
                  <ExternalLink href="https://polar.sh/legal/privacy">Polar</ExternalLink> handles checkout, payment
                  details, and the email address you buy with, and issues your license key. We never see your card
                  details.
                </>,
              ],
              [
                "Launch notice",
                "If you enter your email on the pricing page, it is stored in Neon only to send one email when Heimdall Eyes opens, with no marketing list or tracking.",
              ],
            ]}
          />
        </DossierEntry>

        <DossierEntry title="How data is used" fold>
          <SpecRows
            rows={[
              [
                "Purpose",
                "Browser data is used only to provide the scanning, badge, summary, and reporting features described here.",
              ],
              ["Tracking", "Turing Eyes has no ads, analytics, or tracking. It never sells data or uses it for advertising."],
              [
                "Training",
                "Models are never trained on your browsing or scanned posts. Only wrong-verdict reports you choose to send may be used, and they are deleted within 12 months.",
              ],
              [
                "Limited Use",
                <>
                  Turing Eyes complies with the Limited Use restrictions in the{" "}
                  <ExternalLink href="https://developer.chrome.com/docs/webstore/program-policies/policies#limited_use">
                    Chrome Web Store User Data Policy
                  </ExternalLink>
                  .
                </>,
              ],
            ]}
          />
        </DossierEntry>

        <DossierEntry title="Contact">
          <SpecRows
            rows={[
              ["Policy updated", "December 30, 2026"],
              [
                "Privacy and billing",
                <>
                  Write to <a href="mailto:turing-eyes@micr.dev">turing-eyes@micr.dev</a> or use the developer
                  contact on the Turing Eyes store listing.
                </>,
              ],
              [
                "Technical bugs",
                <>
                  <ExternalLink href="https://github.com/Microck/turing-eyes/issues/new">
                    Open a public issue on GitHub
                  </ExternalLink>
                  . Please leave out private text and account details.
                </>,
              ],
            ]}
          />
        </DossierEntry>
      </Dossier>
    </SiteLayout>
  );
}
