# Atacama Interactive Design System

Atacama Downloader utilizes a bespoke design system tailored for extreme fluidity, minimalism, and dynamic aesthetics. We call this the **Atacama Interactive Design**.

## Core Philosophy

1. **Minimalist & Flat (No Shadows):** We eliminate all drop-shadows, box-shadows, and glowing elements. Separation between layers is achieved strictly through translucent borders, contrasting opacity, and backdrop blurring.
2. **Glassmorphism:** The interface relies heavily on layered transparent panels with underlying blurs, simulating frosted glass.
3. **Fluid & Dynamic:** Interactive elements (like buttons and inputs) actively respond to user input by morphing their shapes, providing a tactile and liquid-like feel.
4. **Responsive Integrity:** Components must fluidly adapt and span beautifully across all form factors without awkward stacking or misalignment.

## Monet Color Palette

Atacama's color language is inspired by the _Monet_ theme algorithm, generating a harmonious, pastel-leaning, blue-tinted palette throughout the application. We use semantic variable naming mapped to Tailwind utility classes.

- **Surface Container Highest (`bg-surface-container-highest`)**: Used for the most elevated translucent panels (cards, blocks).
- **Primary (`bg-primary`, `text-on-primary`)**: A distinct, yet soft pastel blue. Used for primary actions like "Save settings" or "Add plugin".
- **Secondary Container (`bg-secondary-container`, `text-on-secondary-container`)**: A soft, muted grayish-blue. Used for alternative or secondary actions like "Directory" or "Browse".
- **Error Container (`bg-error-container`, `text-on-error-container`)**: A soft, pastel red. Used exclusively for destructive actions to ensure it doesn't jarringly clash with the calm Monet aesthetic.

_Note: Hardcoded legacy colors (e.g., `bg-surface-500`, `text-surface-900`) and the `dark:` variant are strictly prohibited. The theme automatically scales globally via semantic variables._

## Component Guidelines & Classes

When building or modifying components in SvelteKit, strictly adhere to the following proprietary classes located in `layout.css`:

### 1. Glassmorphism Panels

Use these classes to construct cards, modals, or overlapping containers:

- **`atacama-glass`**: Standard glass panel. Uses strong backdrop blurring.
- **`atacama-glass-subtle`**: A lighter touch of blur and opacity, perfect for nested elements.
- **`atacama-glass-panel`**: Heavy blur for major elevated surfaces like Modals.

### 2. Interactive Morphing Shapes

Interactive elements should exhibit our signature "morphing" behavior—where standard curved borders gracefully morph into tighter radii when hovered or pressed.

- **`atacama-shape-morph`**: Apply this to standard buttons. It smoothly transitions the `border-radius` upon interaction.
- **`atacama-icon-btn-morph`**: Apply this specifically to square/circular icon buttons (like sidebar navigation).

_Usage Example:_

```svelte
<button
	class="state-layer atacama-shape-morph flex items-center justify-center bg-primary px-6 py-2.5 text-on-primary transition-colors outline-none"
>
	Action Button
</button>
```

_(Always pair morphing classes with `state-layer` for proper opacity-based interaction overlays)._
