# Workshop disciplines: vehicles and technology

## Design direction

MakeDo has two distinct workshop disciplines:

1. **Vehicle workshop** — recover, restore, fabricate, assemble and install vehicle parts and complete rigs.
2. **Technology workshop** — diagnose, repair, modify and build computers and other electronic equipment, including component-level and motherboard-scale upgrades.

They share the game's underlying systems for inventory, recipes, machine interaction, time, progression and saving. They must not be collapsed into one generic crafting menu. Each discipline has its own physical equipment, workflows, parts and specialist progression.

## Shared machine framework

A machine is a physical object in the world. The player approaches it, loads or presents an item, performs a job, and collects the result. A contextual interface may show compatible jobs and detailed information, but the machine itself remains present and important.

A future machine definition should describe:

- Stable machine ID and discipline: `vehicle` or `technology`.
- Machine category and display name.
- Physical footprint, interaction point and visual model.
- Accepted input item/part types and output types.
- Available jobs/recipes, required materials and tools.
- Processing duration and any power, fuel or consumable requirements.
- Skill, workshop tier or equipment requirements.
- Lifecycle state: idle, loaded, processing, output-ready, blocked or broken.
- Condition, maintenance needs and upgrade hooks where appropriate.

Keep the simulation rules in `src/sim/`; client-side code should render machines and send player actions rather than implement crafting rules.

## Vehicle workshop

Vehicle jobs are about mechanical assemblies and physical installation.

### Equipment families

**Restoration and diagnosis**
- Parts cleaning station
- Component inspection / test bench
- Engine rebuild stand
- Hydraulic press
- Sandblasting cabinet

**Manufacturing and fabrication**
- Metal lathe
- Milling machine
- Welding and fabrication bay
- Sheet-metal forming tools
- Paint preparation and spray booth

**Crafting and assembly**
- General mechanical workbench
- Engine assembly bench
- Electrical repair bench
- Tyre fitting and balancing machine
- Upholstery and trim bench

**Installation**
- Vehicle lift or inspection pit
- Engine hoist
- Transmission jack
- Wheel alignment equipment

The vehicle workflow should eventually support recovering a part from a wreck, cleaning and inspecting it, repairing or machining it, assembling it into a larger unit, then installing and testing it on a vehicle.

## Technology workshop

Technology work is a separate discipline focused on electronic components, circuit boards, computing hardware and custom devices.

### Equipment families

**Diagnosis and testing**
- ESD-safe electronics workbench
- Multimeter and component tester
- Bench power supply
- Oscilloscope / signal analyser
- PC diagnostic test bench

**Repair and board work**
- Soldering station
- Hot-air rework station
- PCB inspection microscope
- Board cleaning station
- Precision tool and component storage

**Computer building and upgrades**
- PC assembly bench
- Motherboard test fixture
- Firmware / BIOS programming station
- Cable preparation and crimping station
- Thermal testing station

**Advanced fabrication (later progression)**
- PCB prototyping equipment
- 3D printer / enclosure fabrication
- CNC or precision milling for cases and brackets
- Electronics production line

### Technology build scope

The player should be able to work at several scales:

1. **Component replacement:** cables, connectors, capacitors, fans, storage devices and other replaceable parts.
2. **PC upgrades:** RAM, CPU, GPU, storage, PSU and cooling.
3. **Motherboard-level work:** diagnose faults, replace damaged components, repair traces or sockets where the game supports it, and handle firmware compatibility.
4. **Custom builds:** assemble a complete computer or specialist electronic device from compatible recovered and manufactured components.
5. **Testing and commissioning:** verify power, compatibility, stability, temperatures and function before using or selling the build.

Compatibility should matter. For example, a CPU must match the motherboard socket and firmware support; memory must match the board's supported generation and configuration; the PSU must provide suitable capacity and connectors; and cooling must be adequate for the installed hardware. These should be represented as game rules, not just descriptive flavour.

Custom technology can later extend beyond PCs into communications equipment, networking devices, sensors, control systems and other useful electronics.

## Progression and economy

The two disciplines can share broad workshop ownership progression while retaining separate specialist unlocks.

- **Makeshift yard:** hand tools, a basic workbench, salvaged parts and simple repairs.
- **Basic workshop:** dedicated vehicle bench and ESD-safe electronics bench.
- **Established workshop:** engine equipment, solder/rework tools, diagnostic instruments and reliable power.
- **Specialist facility:** precision machining, motherboard repair, advanced diagnostics and fabrication.
- **Advanced operation:** specialist production equipment and larger custom builds.

Unlocks should come from a combination of recovered equipment, money/materials, practical jobs and demonstrated capability. Avoid making every machine available from the start.

## Implementation order

Build this incrementally. Do not attempt to implement every machine at once.

1. Stabilise the existing save, salvage and recovered-part foundation.
2. Introduce shared machine definitions and physical station interaction.
3. Implement one small vehicle job end-to-end.
4. Implement a separate electronics workbench and one component-level repair/build job.
5. Add PC assembly and motherboard compatibility as a deeper technology progression.
6. Expand specialist machines only when their jobs are supported by actual simulation rules.

The first technology milestone should be a physical electronics bench that can inspect a recovered electronic component and perform a simple, clearly modelled repair or test. The first vehicle milestone can use the existing recovered `PartRef` inventory and should lead toward fitting parts to a rig.

## Design constraints

- No universal crafting menu that replaces physical workshop equipment.
- No arbitrary upgrades that ignore component compatibility.
- Machines need clear inputs, outputs and visible states.
- The player should understand why a job is blocked: missing part, incompatible component, missing tool, insufficient power or damaged machine.
- Persist machine contents and job progress in saves once machines become stateful.
- Keep the first playable implementation small and testable; expand through complete working workflows rather than a large list of empty props.
