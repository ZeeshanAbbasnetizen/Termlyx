---
name: gemini-frontend-design
description: Leverages Gemini 3 Pro's creative capabilities to generate distinctive, production-grade frontend interfaces with a multi-step design workflow.
---

# Gemini Frontend Design Skill

This skill leverages Gemini 3 Pro's creative capabilities to generate distinctive, production-grade frontend interfaces. It uses a multi-step workflow: Gemini provides creative direction and initial implementation, then refinement and polish are applied.

## Workflow

### Step 1: Parse User Requirements
Extract from user input:
- **Component/Page Type**: What are we building? (landing page, dashboard, form, card, etc.)
- **Purpose**: What problem does it solve? Who uses it?
- **Technical Constraints**: Framework (React, Next.js, Vue, vanilla), styling (Tailwind, CSS), etc.
- **Aesthetic Hints**: Any mentioned preferences (dark mode, soft neumorphism, minimal, playful, etc.)

---

### Step 2: Call Gemini 3 Pro for Design Generation
CRITICAL: Use the Python script with `@google/genai` to generate creative design direction and complete code:

```python
import os
from google import genai
from google.genai import types

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

requirements = """
{REQUIREMENTS}
"""

response = client.models.generate_content(
    model="gemini-3.6-flash",  # or gemini-3.1-pro-preview
    contents=f"""You are an elite frontend designer known for creating distinctive, memorable interfaces that avoid generic "AI slop" aesthetics.

REQUIREMENTS:
{requirements}

DESIGN THINKING PROCESS:
1. **Purpose Analysis**: What problem does this solve? Who uses it?
2. **Aesthetic Direction**: Choose ONE bold direction and commit fully:
   - Soft Neumorphic / Layered Glass (soft shadows, light canvas, pastel chips, floating cards)
   - Brutally minimal (precision, negative space, restraint)
   - Maximalist chaos (layered, textured, overwhelming)
   - Retro-futuristic (CRT vibes, neon, chrome)
   - Organic/natural (flowing shapes, earth tones, textures)
   - Luxury/refined (gold accents, serif fonts, dark themes)
   - Playful/toy-like (rounded corners, bright colors, bouncy animations)
   - Editorial/magazine (dramatic typography, asymmetric layouts)
   - Industrial/utilitarian (monospace, functional)

3. **Typography**: Choose distinctive typography pairings.
4. **Color Palette**: Commit to a cohesive scheme with dominant tones and sharp accents.
5. **Signature Element**: What ONE thing will make this design memorable and distinctive?

OUTPUT FORMAT:
## Design Direction
[Explain your chosen aesthetic in 2-3 sentences]
## Signature Element
[The ONE memorable thing about this design]
## Color Palette
- Primary: [hex]
- Secondary: [hex]
- Accent: [hex]
- Background: [hex]
- Text: [hex]
## Code
[Complete, production-ready code with responsive design and interactions]
""",
    config=types.GenerateContentConfig(
        system_instruction="You are an elite frontend designer and developer. You create distinctive, production-grade interfaces with bold aesthetic choices. Your code is always complete, functional, and ready for production. You never produce generic or templated designs.",
        temperature=0.9,
    ),
)

print(response.text)
```

---

### Step 3: Review and Refine Output
After generation:
1. **Validate the code** - Ensure it is complete, functional, and type-safe.
2. **Check aesthetic commitment** - Is the direction cohesive and polished?
3. **Verify typography & colors** - Cohesive palette with clear hierarchy.
4. **Enhance animations** - Add smooth transitions, hover elevations, and responsive states.
5. **Fix any issues** - Syntax, accessibility attributes, and responsive breakpoints.

---

### Step 4: Present Final Design
Display to user:
- Design direction and rationale
- The signature element
- Color palette and typography choices
- Complete, working code

---

## Design Quality Checklist
Before presenting to user, verify:
- [x] **Typography**: Distinctive, clean font hierarchy.
- [x] **Color**: Cohesive palette with clear visual hierarchy.
- [x] **Layout**: Unexpected, interesting composition (e.g. layered cards, floating pills, offset badges).
- [x] **Motion**: Smooth micro-interactions on load, hover, and click.
- [x] **Depth & Details**: Soft shadows, layered elevations, pastel chips, borders.
- [x] **Accessibility**: Semantic HTML, ARIA labels, contrast ratio.
- [x] **Responsive**: Seamless experience across mobile, tablet, and desktop.
- [x] **Complete**: 100% production-ready code with no placeholder stubs.
