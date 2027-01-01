# Attribution & Model License

Turing Eyes (v0.3.0+) runs **Turing 4B INT4** (`Microck/turing-4b-int4`), a browser-quantized build of **Turing 4B** (`Microck/turing-4b`), trained clean-room from `Qwen/Qwen3.5-4B-Base`.

- **Base model**: [`Qwen/Qwen3.5-4B-Base`](https://huggingface.co/Qwen/Qwen3.5-4B-Base) by the Qwen Team (Apache-2.0).
- **Published weights**: [`Microck/turing-4b`](https://huggingface.co/Microck/turing-4b) (BF16), [`Microck/turing-4b-int4`](https://huggingface.co/Microck/turing-4b-int4) (WebGPU INT4), and [`Microck/turing-9b`](https://huggingface.co/Microck/turing-9b) (BF16 / L4 INT8).
- **Model weight license**: [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/). Free for non-commercial use with attribution and share-alike. Commercial licensing is available via `turing-eyes@micr.dev`.
- **Legacy weights (v0.2.9 and earlier)**: Earlier extension versions download an INT4 quantization of [`mesmertech/mesmer-ai-detector-4b`](https://huggingface.co/mesmertech/mesmer-ai-detector-4b), archived at [`Microck/turing-eyes-mesmer-legacy-int4`](https://huggingface.co/Microck/turing-eyes-mesmer-legacy-int4) under CC BY-NC-SA 4.0.
- **Tokenizer**: Bundled `extension/tokenizers.mjs` (`extension/tokenizers-license.txt`, Apache-2.0).
- **Typography**: `Plus Jakarta Sans` and `Azeret Mono` on the website and in the extension (all SIL Open Font License 1.1).

The [original extension and website source](https://github.com/Microck/turing-eyes) is licensed under [AGPL-3.0-only](LICENSE). Third-party code, fonts, base models, and trademarks retain their respective terms. The source distribution does not include model weights.
