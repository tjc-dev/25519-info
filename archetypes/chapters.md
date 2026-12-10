---
title: "Chapter {{ .File.ContentBaseName }} — Field Guide"
chapter: {{ .File.ContentBaseName | strings.TrimLeft "0" | default "4" }}
roman: "IV"
badgeClass: "iv"
door: "ssh -tt user@25519.ai"
subtitle: "Beginner's illustrated field guide."
summary: "Plain-English walkthrough, traps to avoid, and offline verification recipes."
status: "solved"
math: true
weight: {{ .File.ContentBaseName | strings.TrimLeft "0" | default "4" }}
---

## Quick Overview

Add your roadmap diagram in `images/01_roadmap.jpg` and reference it as:

```markdown
![Chapter Roadmap](images/01_roadmap.jpg)
```

## Safety Checklist

1. Verify all signatures offline before submitting.
