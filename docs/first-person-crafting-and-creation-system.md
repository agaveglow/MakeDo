# First-Person Crafting and Creation System

## Purpose

MakeDo's crafting system is a first-person, hands-on creation environment. The player physically builds functional objects from components, tools and materials at appropriate workstations. It is not a recipe menu that converts an ingredient list into a finished item.

The system must support simple improvised tools through to complex electronic gadgets, remote devices, instruments, machines and custom equipment. It should be extensible: new objects should emerge from reusable component types, connection rules, fabrication operations and simulation systems rather than one-off crafting scripts.

## Core design principles

1. **Function before appearance.** Establish a working core, then customise its casing, colour, material, shape and finish. Cosmetic changes must not silently change functional behaviour unless the chosen material or geometry genuinely affects it.
2. **Hands-on first person interaction.** The player sees the workpiece, tools and hands-on operations in the world. Menus and overlays support the process but do not replace it.
3. **Blueprint as guidance, not a recipe lock.** A blueprint describes intended structure, dimensions, components, connections and functional targets. It can show missing steps and tolerances, but should not prevent experimentation or unusual assemblies.
4. **Tools and stations define capability.** The available operations depend on the player's tools, station attachments, materials and skill. A universal crafting station is explicitly avoided.
5. **Components remain real objects.** Parts have identity, dimensions, ports, properties, condition and compatibility. They are assembled, positioned, fastened and connected.
6. **Test the result, don't assume success.** The simulation evaluates what the player actually built. Incorrect polarity, weak fasteners, poor alignment, unsuitable materials or bad code create symptoms and faults rather than being automatically corrected.
7. **Shared foundation, specialised disciplines.** Mechanical, electrical, electronic, software, fabrication and finishing workflows share inventory, component, blueprint and interaction foundations, but retain discipline-specific rules.

## Player workflow

### 1. Start a design

The player can:
- Select a discovered or purchased blueprint.
- Duplicate and modify an existing design.
- Start from a blank workpiece or project.
- Save a personal design as a reusable blueprint once it has been documented.

A blueprint can contain:
- Intended purpose and functional targets.
- An assembly tree and component instances.
- Required interfaces, terminals and connection types.
- Suggested dimensions, tolerances and material properties.
- Wiring or signal diagrams where relevant.
- Fabrication drawings and operation notes.
- Optional appearance references.

Blueprints should support substitutions. A suggested component may be replaced by another part if its actual properties and interfaces make the design viable.

### 2. Prepare the workpiece

The player selects a suitable workstation and physically prepares the material or base object. Depending on the task, this may involve measuring, marking, clamping, cutting, drilling, shaping, stripping, cleaning or mounting.

The workstation checks capability, not recipe membership. For example, a basic bench may hold and assemble parts but lack the precision tooling required for a fine PCB operation.

### 3. Build the functional core

The player creates the object's essential structure and function:
- A basic multitool might begin with a handle, pivot, tool elements and locking mechanism.
- A remote device might begin with a power source, controller, input controls and output interface.
- A sensor gadget might begin with a sensor, circuit, power regulation and a housing that protects its components.

The player places and aligns individual components, then fastens or connects them using the appropriate method. Operations should be visible and tactile: selecting a tool, positioning it, applying it and seeing the result.

### 4. Integrate and configure

Add optional or advanced systems:
- Batteries and power regulation.
- Switches, buttons, dials and displays.
- Sensors, actuators, motors and indicators.
- Individual wires, terminals, connectors and circuit boards.
- Microcontrollers, processors, firmware and configuration.
- Mechanical linkages, gears, springs, pivots and fasteners.

Connections are typed and explicit. A part that physically fits is not necessarily electrically, mechanically or logically compatible.

### 5. Test, diagnose and refine

The player uses appropriate test equipment and performs functional checks. The game reports observations and symptoms rather than simply saying the recipe failed.

Examples:
- A multitool opens but its locking mechanism slips under load.
- A remote powers on but its transmitter is misconfigured or its antenna connection is poor.
- A gadget draws too much current, overheats or has an intermittent connection.
- A casing is attractive but blocks a sensor or prevents access to a serviceable component.

The player can return to the assembly, replace parts, rework joints, adjust settings and test again.

### 6. Finish and customise appearance

Once the functional core exists, the player can personalise its appearance:
- Change colours and surface finishes.
- Apply paint, coatings, decals, labels and markings.
- Select casing panels, grips, handles and covers.
- Add decorative elements, trim, lights and non-functional attachments.
- Adjust supported geometry and proportions within fabrication limits.

Appearance is a separate layer in the design model. It should not overwrite component identities or functional connections. Cosmetic shells may still have physical consequences where appropriate: mass, heat insulation, impact protection, water resistance, dimensions or blocked vents/sensors.

## Workstations and specialist methods

Workstations are modular environments with tool slots, fixtures, power/data utilities and capability levels. Their capabilities should be data-driven so new stations and upgrades can be added without rewriting the crafting system.

| Workstation | Typical operations | Example creations |
|---|---|---|
| General assembly bench | Measure, clamp, hand-fit, fasten, basic assembly | Simple tools, handles, brackets, enclosures |
| Mechanical workshop | Drill, cut, tap, file, press, align, lubricate | Multitools, mechanisms, hinges, compact machines |
| Electronics bench | Strip, crimp, solder, desolder, test continuity, assemble circuits | Remote devices, controllers, sensors, gadgets |
| PCB/fine electronics station | Prepare boards, place components, inspect traces, rework fine joints | Custom circuit boards and compact electronics |
| Fabrication station | Cut, bend, form, machine and join materials | Frames, housings, custom brackets and panels |
| Computer/programming station | Write, flash, configure and debug software/firmware | Programmable remotes, smart devices, controllers |
| Finishing station | Paint, coat, texture, label and apply surface treatments | Custom appearance and protective finishes |
| Test and calibration bench | Measure electrical, mechanical, thermal and signal behaviour | Validation and fault diagnosis |

A station's capability should depend on installed equipment and utilities. Upgrades may add precision, supported material types, work area, clamping options, extraction, power, diagnostic instruments or automation.

## Tools and operations

Tools are functional equipment, not just unlock tokens. A tool has a purpose, interaction method, condition and capability range.

### General and mechanical
- Tape measure, ruler, square, calipers and marking tools.
- Vice, clamps, jigs and alignment fixtures.
- Screwdrivers, spanners, pliers, cutters and files.
- Drill, taps, dies, saws and presses.
- Riveting, fastening, joining and bearing-installation tools.

### Electrical and electronics
- Wire cutters and strippers.
- Crimping tools and connector dies.
- Soldering iron, hot air and desoldering tools.
- Multimeter, continuity tester, bench power supply.
- Oscilloscope, logic analyser and signal generator.
- Magnification and inspection equipment.

### Fabrication and finishing
- Cutting, bending, drilling and shaping tools.
- Material-specific joining tools.
- Sanding, polishing and surface preparation.
- Paint application, masking and coating equipment.

The operation model should capture the action, target, tool, material, parameters and outcome. Tool quality, wear, player technique and workpiece condition can influence precision and reliability.

## First-person interaction and UI

Keep the physical workpiece central and visible. Use contextual interaction prompts and restrained overlays.

Suggested layout:
- **World view:** first-person view of the bench, workpiece, hands and tools.
- **Blueprint overlay:** optional ghosted geometry, dimensions, labels and connection paths.
- **Part selection:** nearby tray, inventory or assembly tree for choosing a component.
- **Operation prompt:** current tool, target surface/port, required action and relevant control.
- **Inspection overlay:** dimensions, material, condition, ports, compatibility and test readings.
- **Progress/evidence panel:** completed operations, outstanding blueprint targets and detected faults.

Interaction should be contextual:
- Pick up, place, rotate and align components.
- Clamp or fixture a workpiece before precision operations.
- Select a tool and target a surface, fastener, terminal or feature.
- Perform an operation through a short, readable interaction sequence.
- Inspect at close range and zoom in for precision work.
- Undo only where physically plausible; otherwise allow disassembly, rework or replacement.

Do not turn every action into a long repetitive minigame. Use interaction depth where it changes the outcome: alignment, soldering, crimp quality, drilling accuracy, fastening torque and calibration are meaningful candidates.

## Data and simulation architecture

The crafting system should build on the existing MakeDo component and connection direction.

### Core data concepts

- **Blueprint:** reusable design intent, assembly hierarchy, constraints and optional appearance data.
- **Craft project:** a player's in-progress instance of a blueprint or blank design.
- **Workpiece:** the physical object currently being modified.
- **Component instance:** unique part with type, dimensions, material, condition, properties and ports.
- **Port/interface:** typed attachment, electrical terminal, fluid connection, data interface or mechanical coupling.
- **Connection:** explicit relationship between compatible ports, with relevant properties such as fastening method, wire gauge, resistance or signal type.
- **Operation:** a recorded fabrication, assembly, finishing, programming or test action.
- **Workstation:** available operations, tool slots, fixtures, utilities and capability parameters.
- **Tool instance:** supported operations, precision/capacity, condition and installed consumables.
- **Appearance layer:** colours, finishes, decals, cosmetic geometry and optional physical effects.

### Important separation

Keep three concerns distinct:
1. **Design intent:** what the blueprint proposes.
2. **Physical construction:** what components and connections the player actually made.
3. **Observed behaviour:** what the simulation determines from the real construction.

The blueprint must never be treated as proof that the player built the intended object. The physical assembly is authoritative.

### Persistence

Save project identity, blueprint reference/version, component instances, placements, orientations, connections, material usage, operation history where needed, component condition, firmware/configuration and appearance data. Introduce versioned save migrations and regression tests before adding persistent crafting state to existing saves.

## Suggested first playable slice

Start with a small but expressive creation loop rather than a large catalogue.

**Prototype object: a simple handheld remote device.**

1. Open a small electronics workbench in first person.
2. Select a blank project or a basic remote blueprint.
3. Choose and mount a simple base/board.
4. Add a power source, controller, button and transmitter module.
5. Connect the required terminals with individual wires or a simple board connection.
6. Fit a basic casing and check that the controls and ports remain accessible.
7. Flash or configure basic firmware at a computer station.
8. Test power, button input and transmission at the test bench.
9. Diagnose and correct a deliberate fault.
10. Apply colours, casing panels and decals without rebuilding the functional core.

This prototype proves the important architecture: blueprint guidance, physical component instances, workstation-specific operations, explicit connections, functional testing and a separate appearance layer.

## Implementation phases

- **C0 — Interaction foundation:** first-person workbench mode, workpiece focus, pickup/place/rotate, contextual tool selection and inspection.
- **C1 — Blueprint and project model:** create/open projects, blueprint ghosting, assembly tree, component requirements and progress evidence.
- **C2 — Physical assembly:** component instances, ports, alignment, fasteners and disassembly.
- **C3 — Crafting operations:** tool capabilities, material operations, operation outcomes and workstation capability checks.
- **C4 — Electronics prototype:** remote device, power, controls, terminal-level wiring, firmware/configuration and test equipment.
- **C5 — Appearance layer:** colour, finish, casing variants, decals and cosmetic attachments.
- **C6 — Expansion:** multitools, sensors, handheld gadgets, mechanical devices, PC/electronics builds and more advanced fabrication.

## Acceptance criteria

The first playable crafting slice is successful when:
- The player performs creation in first person at a physical workstation.
- A blueprint guides but does not dictate the final object.
- Components are individually selected, positioned and connected.
- Workstation and tool capabilities affect which operations are possible.
- The object can be assembled incorrectly and produce understandable faults.
- The player can inspect, test, diagnose, rework and retest it.
- Appearance can be customised independently of the functional core.
- The project can be saved and restored without losing component identity or connections.
- The architecture supports new object families without a bespoke crafting menu for each one.


## Resource gathering and essential tool progression

Tools are a primary progression system. They should let the player reach, recover, process and understand resources that were previously inaccessible. Progression should come from acquiring capabilities and learning processes, not simply reaching a level or collecting enough generic currency.

### Core loop

1. **Scavenge by hand:** collect loose scrap, timber, basic fasteners, discarded containers and visibly accessible components.
2. **Make or find basic tools:** use recovered materials to create simple hand tools, or discover usable tools in the world.
3. **Unlock new recovery methods:** cut, pry, dismantle, drill, strip, extract, test and separate materials.
4. **Process raw resources:** turn recovered material into usable stock such as cut lengths, sheet, rods, wire, sorted components and prepared blanks.
5. **Build better tools and stations:** use processed materials and recovered specialist components to access more demanding operations.
6. **Reach new resource sources:** tackle sealed equipment, larger machinery, industrial scrap, electronic waste and hazardous or difficult environments using suitable equipment.

A tool should unlock an operation, not a fixed loot table. The same tool may be useful on many different objects, while the object's material, construction and condition determine the result.

### Essential early tools

| Tool | Core use | New opportunities |
|---|---|---|
| Pry bar | Lever apart nailed, wedged or clipped objects | Pallets, crates, panels, basic dismantling |
| Hammer | Drive, loosen and shape simple materials | Fasteners, basic fabrication and repair |
| Screwdriver set | Remove screws and access covers | Appliances, electronics housings, equipment panels |
| Pliers | Grip, bend, twist and pull | Wire recovery, clips, small mechanisms |
| Wire cutters/strippers | Cut and prepare conductors | Reusable wire, electrical repair and custom wiring |
| Adjustable spanner/socket set | Undo nuts and bolts | Mechanical assemblies, vehicle parts and machinery |
| Hand saw/hacksaw | Cut timber, plastic and suitable thin metal | Stock preparation and controlled dismantling |
| Utility knife | Cut packaging, insulation and soft materials | Cable preparation, material trimming |
| Measuring tape/ruler and marker | Measure and mark workpieces | Accurate fabrication and repeatable builds |
| Multimeter | Measure voltage, resistance and continuity | Identify reusable electronics, diagnose faults and verify circuits |

The first tool set should be compact. Avoid requiring a large inventory of near-identical tools before the player can make anything useful.

### Mid-stage specialist tools

- Cordless drill and bit set: drilling, driving fasteners and controlled disassembly.
- Rotary tool: grinding, trimming, sanding and precision material removal.
- Soldering iron: repair boards, join wires and build simple circuits.
- Crimping tool and connector dies: make reliable cable terminations.
- Bench vice and clamps: hold workpieces for accurate operations.
- Heat gun: controlled heat-shrink, softening and selected repair operations.
- Bench power supply: power and test electronic assemblies safely.
- Calipers and square: precision measurement and alignment.
- Tap and die set: create and repair threaded holes and fasteners.

### Advanced equipment

- Drill press, pillar drill and milling equipment.
- Metal cutting, bending and forming equipment.
- Welding or specialist joining equipment.
- PCB rework station, hot air and magnification.
- Oscilloscope, logic analyser and signal generator.
- Material separation and recovery equipment.
- Diagnostic scanners and programmable test rigs.

Advanced equipment should require suitable workstations, utilities, consumables, safety fixtures and operator capability. Owning a tool alone should not make every operation possible.

### Resource families

Use meaningful material families with distinct recovery and processing behaviour:

- **Timber:** boards, planks, dowels, handles and structural blanks.
- **Ferrous metals:** steel sections, fasteners, plates, shafts and tool stock.
- **Non-ferrous metals:** copper wire, aluminium sheet, brass fittings and heat sinks.
- **Polymers:** plastic housings, insulation, flexible parts and printable stock.
- **Electrical materials:** cable, connectors, switches, fuses, terminals and power supplies.
- **Electronic components:** resistors, capacitors, diodes, transistors, sensors, controllers and displays.
- **Mechanical components:** bearings, springs, gears, shafts, hinges and motors.
- **Consumables:** solder, flux, abrasive sheets, drill bits, cutting discs, adhesives and coatings.

Avoid reducing all recovered material to generic scrap. A damaged device may contain a reusable motor, connector, copper wire, fasteners and a casing, each recovered through different operations.

### Resource recovery is physical

A target object should expose meaningful construction and material clues. The player chooses an approach based on what they can see and inspect.

Examples:
- Unscrew an access panel to preserve its fasteners and avoid damaging the casing.
- Pry it open quickly but risk bending or breaking clips.
- Cut a cable to recover it quickly, but lose reusable connectors.
- Desolder a component carefully to preserve it, or remove the board destructively for faster bulk recovery.
- Strip a machine down in stages to recover valuable subassemblies before separating raw materials.

Tool choice, target material, access, technique and tool condition influence speed, damage and recovery quality. Do not make every object yield the same resources regardless of how it is dismantled.

### Tool condition, consumables and repair

Tools can wear, become blunt, lose calibration or fail. Wear should be legible and repairable:
- Cutting edges dull and may need sharpening or replacement.
- Drill bits wear or break under poor technique.
- Batteries discharge and can be swapped or charged.
- Soldering tips oxidise and need cleaning or replacement.
- Measuring instruments can lose calibration.
- Consumables are consumed by relevant operations, not by arbitrary timers.

Basic hand tools should be repairable with accessible materials. Specialist tools may require replacement parts, calibration or a more capable station. Avoid excessive durability micromanagement: wear should create meaningful maintenance decisions, not constant busywork.

### Progression without hard recipe locks

- Show why an operation cannot currently be performed: missing tool, insufficient reach, unsuitable material, no fixture, unavailable station capability or missing consumable.
- Allow alternative methods when physically plausible. A hacksaw may substitute for a powered metal saw, but take longer and produce a rougher cut.
- Let players improvise. A makeshift tool can work with lower precision, higher effort or greater risk.
- Make discoveries useful: inspecting an unfamiliar object can reveal material, fastener type, hidden access points or likely recoverable components.
- Do not gate basic creativity behind arbitrary character levels. Progression is primarily about tools, knowledge, resources, workstations and player experimentation.

### First progression milestone

The initial playable resource loop should support:
1. Collect loose timber, scrap and discarded components by hand.
2. Find or assemble a basic pry bar, hammer and screwdriver.
3. Dismantle a crate and a discarded appliance using different approaches.
4. Recover fasteners, wire, a motor, a switch and useful casing material.
5. Use pliers and wire cutters to recover and prepare conductors.
6. Build a simple workbench fixture and a basic electronics tool setup.
7. Assemble and test a rudimentary remote device.
8. Discover that better tools and careful recovery preserve more valuable components.

This gives the player a reason to explore, salvage, craft, maintain tools and improve their workshop before expanding into larger machines and advanced engineering.
