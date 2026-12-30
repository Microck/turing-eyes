# Turing Eyes privacy policy

Updated December 30, 2026

Turing Eyes checks text for signs of AI writing on your device. Scanning is fully local, and the extension never sends posts, comments, selected text or scan results automatically. Text leaves your device only if you choose to report a wrong verdict, as described below. Turing Eyes has no ads, analytics or tracking.

## What the extension reads

When you enable scanning, Turing Eyes reads visible posts and comments on the supported sites you choose. For collapsed posts on X, it reads the full text already loaded for that post without requesting it from a server. On supported profile pages, it summarizes the posts it scans. It uses the page layout to place badges next to the right posts. You can turn individual sites or all automatic scans off in the popup.

If you enable the right-click option, Turing Eyes reads the text you select when you choose the check command. It uses temporary access to that tab to display the result.

## What stays on your device

Turing Eyes processes text in memory. The detector keeps up to 100 recent inputs and results in memory to avoid repeating scans. It releases that cache when you turn scanning off or after 15 minutes without a request. The extension does not write post text or selections to disk.

The browser stores your preferences and up to 480 recent scan records. Each record contains a timestamp, scores and a verdict. The log does not include text, page addresses or author names. The dashboard shows the last 24 hours. Older entries are removed when a new result is logged, so they can remain on disk between scans. The browser also keeps temporary loading and scan status for the current session.

## Wrong-verdict reports

If you think a verdict is wrong, you can report it from the thumbs-down icon in the result. This is optional. The extension sends nothing until you click the icon, see the text that will be sent and choose **Send report**.

Before showing you the text, the extension removes the @handles, web links and email addresses it recognizes. This can miss some personal details, so check the text and choose **Edit** to remove anything else you do not want to send.

A report contains:

- the text as you reviewed or edited it
- the verdict, its scores, the cutoff, your custom threshold if you set one and the number of sections scanned
- the reasons you selected, including what you think the verdict should have been
- the name of the platform, such as X or Reddit, or a note that the text was a selection
- the model version and extension version

A report does not include your account handle, the page address, the author's name or cookies. The name of a person can still appear if it is part of the text.

The Turing Eyes API stores the report, a hash of its text, its word count, when it was first and last sent and how many times the same text was reported. Reports are used to evaluate and improve future Turing models (including calibration and training) and are kept for up to 12 months. Your IP address is used briefly to limit how many reports can be sent and is not stored with them. The API runs on Cloudflare and stores reports in a Neon database.

**Hide**, in the same panel, hides the badge on that post and sends nothing.

## Model downloads

When you start the download, your browser fetches about 2.9 GB of [model files from Hugging Face](https://huggingface.co/Microck/turing-4b-int4). The extension requests the browser's `unlimitedStorage` permission solely to cache these local model weight files in browser storage (Cache API) without quota eviction so you do not have to re-download them. The browser may request missing files again if a download was interrupted. The file hosts receive ordinary network information such as your IP address and the requested file name. These requests omit account cookies and scanned text. See [Hugging Face’s privacy policy](https://huggingface.co/privacy).

Choose **Settings** and then **Clear cached model** to remove the downloaded files and stop scanning. To remove the extension and its stored preferences and scan log, uninstall Turing Eyes.

## How data is used

Turing Eyes uses browser data only to provide the scanning, badge, summary and reporting features described here. It never sells data, uses it for advertising, or trains models on your browsing or scanned posts. Only wrong-verdict reports you explicitly choose to send may be used to evaluate and improve future Turing models, and they are deleted within 12 months. Turing Eyes complies with the Limited Use restrictions in the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies#limited_use).

## Contact

For privacy questions, use the developer contact on the Turing Eyes store listing. Please leave private text and account details out of reports.
