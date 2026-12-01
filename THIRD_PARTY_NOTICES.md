# Third-party material

The MIT license in this repository applies to the original CropClue code and documentation. Third-party excerpts retain the terms below. Installed dependencies retain their respective licenses.

## Plantwise Diagnostic Field Guide

Phil Taylor (compiler), *Plantwise Diagnostic Field Guide: A tool to diagnose crop problems and make recommendations for their management*. CABI, Wallingford, UK, 2015. ISBN 978 1 78064 676 3.

Copyright © CAB International 2015. Published by CABI on behalf of Plantwise.

- [Publisher's publication record](https://www.cabi.org/cabi-publications/plantwise-diagnostic-field-guide/)
- [Source PDF and copyright notice on PDF page 4](https://www.planthealthcentre.scot/sites/www.planthealthcentre.scot/files/inline-files/Plantwise%20Diagnostic%20Field%20Guide.pdf#page=4)

The publication identifies its license as Creative Commons Attribution-Noncommercial (CC BY-NC). The notice authorizes reproduction for educational or other noncommercial purposes with full source acknowledgement. Reproduction for resale or other commercial purposes requires prior written permission from the copyright holder. The notice does not specify a Creative Commons license version.

### Included material and processing

The following files contain short text excerpts from the guide:

- `examples/guide-excerpts/Crop_health/chunk_55.txt`
- `examples/guide-excerpts/Crop_health/chunk_80.txt`
- `examples/guide-excerpts/Crop_health/chunk_81.txt`
- `examples/guide-excerpts/Crop_health/chunk_82.txt`
- `examples/guide-excerpts/Crop_health/chunk_103.txt`
- `examples/guide-excerpts/Crop_health/chunk_122.txt`

The text was extracted, divided into chunks, shortened, and normalized for whitespace. Chunk numbers identify project extraction files rather than publication page numbers. Some extracted passages are sentence fragments.

Copies of those excerpts appear in the `quote` and source `text` fields of `frontend/checks.json`. Matching strings in `backend/diagnosis.py` locate the corresponding guide passages. These excerpts and matching source text retain CABI's copyright and CC BY-NC terms.

CropClue's MIT license grants permissions for its original software. Commercial use of the included CABI material requires the permission described above. When redistributing the excerpts, retain this notice and the source acknowledgement. This project does not claim endorsement by CABI or Plantwise.
