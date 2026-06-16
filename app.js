/* AURA — The IT Girl Side-Quest Hub Logic */

// ==========================================
// AUDIO SYNTHESIZER (Web Audio API)
// ==========================================
class SoundSynth {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.rainSource = null;
        this.humSourceL = null;
        this.humSourceR = null;
        this.currentAmbient = 'mute';
        this.volumeVal = 0.5;
    }
    
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(this.volumeVal, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);
        }
    }
    
    setVolume(value) {
        this.volumeVal = value;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setValueAtTime(this.volumeVal, this.ctx.currentTime);
        }
    }
    
    playClick() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(900, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.04);
        
        gain.gain.setValueAtTime(0.015, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.04);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.04);
    }
    
    playSuccess() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, this.ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, this.ctx.currentTime + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, this.ctx.currentTime + 0.2); // G5
        
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.35);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.35);
    }
    
    playLevelUp() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime + (index * 0.08));
            
            gain.gain.setValueAtTime(0.12, this.ctx.currentTime + (index * 0.08));
            gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + (index * 0.08) + 0.25);
            
            osc.start(this.ctx.currentTime + (index * 0.08));
            osc.stop(this.ctx.currentTime + (index * 0.08) + 0.25);
        });
    }
    
    playRain() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.stopAmbient();
        
        const bufferSize = 2 * this.ctx.sampleRate;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            output[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = output[i];
            output[i] *= 3.5;
        }
        
        this.rainSource = this.ctx.createBufferSource();
        this.rainSource.buffer = noiseBuffer;
        this.rainSource.loop = true;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(700, this.ctx.currentTime);
        
        this.rainSource.connect(filter);
        filter.connect(this.masterGain);
        
        this.rainSource.start(0);
        this.currentAmbient = 'rain';
    }
    
    playHum() {
        this.init();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.stopAmbient();
        
        this.humSourceL = this.ctx.createOscillator();
        this.humSourceR = this.ctx.createOscillator();
        
        const pannerL = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
        const pannerR = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
        
        this.humSourceL.type = 'sine';
        this.humSourceL.frequency.setValueAtTime(140, this.ctx.currentTime);
        
        this.humSourceR.type = 'sine';
        this.humSourceR.frequency.setValueAtTime(144, this.ctx.currentTime);
        
        if (pannerL && pannerR) {
            pannerL.pan.setValueAtTime(-1, this.ctx.currentTime);
            pannerR.pan.setValueAtTime(1, this.ctx.currentTime);
            
            this.humSourceL.connect(pannerL);
            pannerL.connect(this.masterGain);
            
            this.humSourceR.connect(pannerR);
            pannerR.connect(this.masterGain);
        } else {
            this.humSourceL.connect(this.masterGain);
            this.humSourceR.connect(this.masterGain);
        }
        
        this.humSourceL.start(0);
        this.humSourceR.start(0);
        this.currentAmbient = 'hum';
    }
    
    stopAmbient() {
        if (this.rainSource) {
            try { this.rainSource.stop(); } catch(e){}
            this.rainSource = null;
        }
        if (this.humSourceL) {
            try { this.humSourceL.stop(); } catch(e){}
            this.humSourceL = null;
        }
        if (this.humSourceR) {
            try { this.humSourceR.stop(); } catch(e){}
            this.humSourceR = null;
        }
        this.currentAmbient = 'mute';
    }
}
const synth = new SoundSynth();

// ==========================================
// QUESTS DATABASE
// ==========================================
const QUEST_DB = [
    // OFF-DAY / HIGH ENERGY QUESTS
    {
        id: 'off_deadbugs',
        title: '30s Core Deadbug Protocol',
        category: 'vitality',
        stat: 'vit',
        xp: 20,
        points: 3,
        shift: 'off-day',
        desc: 'Hormone-safe core training. Lie flat, press lower back into floor, slowly extend opposite arm & leg.'
    },
    {
        id: 'off_birddogs',
        title: '30s Stabilizing Bird-Dog Hold',
        category: 'vitality',
        stat: 'vit',
        xp: 20,
        points: 3,
        shift: 'off-day',
        desc: 'Great for lumbar stability. Extend opposite hand & leg on all fours, focusing on hips square.'
    },
    {
        id: 'off_study',
        title: 'Study 1 DevOps/Cloud Concept',
        category: 'intellect',
        stat: 'int',
        xp: 25,
        points: 3,
        shift: 'off-day',
        desc: 'Open the Tech Oracle tab and read through 1 entire card from your modules.'
    },
    {
        id: 'off_chess',
        title: 'Solve 1 Mind Arena Challenge',
        category: 'intellect',
        stat: 'int',
        xp: 25,
        points: 3,
        shift: 'off-day',
        desc: 'Go to Mind Arena and get a correct checkmate or target match.'
    },
    {
        id: 'off_cook',
        title: 'Brew a Zinc-Rich Protein Meal',
        category: 'alchemy',
        stat: 'alc',
        xp: 25,
        points: 3,
        shift: 'off-day',
        desc: 'Use the Meal Alchemist to roll a quick dish and actually eat it. No skipping!'
    },
    {
        id: 'off_manifest',
        title: 'Write a Future Self Oracle Letter',
        category: 'spirit',
        stat: 'spi',
        xp: 20,
        points: 2,
        shift: 'off-day',
        desc: 'Draft your manifestations in the letter writing box below.'
    },

    // DAY SHIFT QUESTS
    {
        id: 'day_stretch',
        title: '1-Min Low-Impact Spine Stretch',
        category: 'vitality',
        stat: 'vit',
        xp: 15,
        points: 2,
        shift: 'day-shift',
        desc: 'Cat-Cow stretch on all fours or seated shoulder rolls. Great for desk work tension.'
    },
    {
        id: 'day_hydrate',
        title: 'Hydration Potion (Drink 500ml)',
        category: 'vitality',
        stat: 'vit',
        xp: 10,
        points: 1,
        shift: 'day-shift',
        desc: 'Fill your aesthetic water bottle and finish it to boost cognitive performance.'
    },
    {
        id: 'day_powershell',
        title: 'Review 1 PowerShell Cmdlet',
        category: 'intellect',
        stat: 'int',
        xp: 15,
        points: 2,
        shift: 'day-shift',
        desc: 'Learn or review a PowerShell script format to automate folder audits.'
    },
    {
        id: 'day_snack',
        title: 'Assemble a PCOD-Safe Snack',
        category: 'alchemy',
        stat: 'alc',
        xp: 15,
        points: 2,
        shift: 'day-shift',
        desc: 'Grab a handful of walnuts or pumpkin seeds (zinc) and fruit. Easy fuel.'
    },
    {
        id: 'day_breathing',
        title: 'Cortisol-Drop Breathing (4 Cycles)',
        category: 'spirit',
        stat: 'spi',
        xp: 10,
        points: 1,
        shift: 'day-shift',
        desc: 'Use the breathing visualizer on the Oracle tab to calm shift work stress.'
    },

    // NIGHT SHIFT QUESTS
    {
        id: 'night_core',
        title: '30s Gentle Pelvic Tilts & Glute Bridge',
        category: 'vitality',
        stat: 'vit',
        xp: 15,
        points: 2,
        shift: 'night-shift',
        desc: 'Lying on your back, gently tilt your pelvis to wake up deep core stabilizers without stressing joints.'
    },
    {
        id: 'night_hydrate',
        title: 'Dry Air Counter (500ml Water)',
        category: 'vitality',
        stat: 'vit',
        xp: 10,
        points: 1,
        shift: 'night-shift',
        desc: 'Server rooms and night shift air cause dehydration. Drink a full glass of water.'
    },
    {
        id: 'night_azure',
        title: 'Review 1 Azure Admin Card',
        category: 'intellect',
        stat: 'int',
        xp: 15,
        points: 2,
        shift: 'night-shift',
        desc: 'Review Entra ID or VNet firewall basics in the Tech Oracle.'
    },
    {
        id: 'night_egg',
        title: 'Brew 5-Min Microwave Egg Mug',
        category: 'alchemy',
        stat: 'alc',
        xp: 15,
        points: 2,
        shift: 'night-shift',
        desc: 'Scramble 2 eggs in a mug, microwave for 90s. Quick protein when cooking feels exhausting.'
    },
    {
        id: 'night_oracle',
        title: 'Draw a Vibe Oracle Card',
        category: 'spirit',
        stat: 'spi',
        xp: 10,
        points: 1,
        shift: 'night-shift',
        desc: 'Flip open the Oracle and let a positive affirmation support your night shift aura.'
    },

    // DOOMSCROLL DETOX / LAZY QUESTS
    {
        id: 'doom_card',
        title: '1 Tech Card Swap (Stop Scroll)',
        category: 'intellect',
        stat: 'int',
        xp: 20,
        points: 3,
        shift: 'lazy-doom',
        desc: 'Read just 1 DevOps flashcard instead of swiping social media. Direct dopamine swap!'
    },
    {
        id: 'doom_chess',
        title: 'Solve 1 Fast Chess Puzzle',
        category: 'intellect',
        stat: 'int',
        xp: 20,
        points: 3,
        shift: 'lazy-doom',
        desc: 'Solve a Chess Tactics riddle in the Mind Arena. Rewire the scrolling impulse.'
    },
    {
        id: 'doom_walk',
        title: 'Walk For 60 Seconds',
        category: 'vitality',
        stat: 'vit',
        xp: 15,
        points: 2,
        shift: 'lazy-doom',
        desc: 'Stand up, walk to the window, look outside, roll your shoulders, stretch your core.'
    },
    {
        id: 'doom_breath',
        title: '1-Min Deep Breathing',
        category: 'spirit',
        stat: 'spi',
        xp: 20,
        points: 3,
        shift: 'lazy-doom',
        desc: 'Trigger the Breathe visualizer and finish three full inhale/hold/exhale cycles.'
    },
    {
        id: 'doom_affirm',
        title: 'Speak Your Affirmation Aloud',
        category: 'spirit',
        stat: 'spi',
        xp: 15,
        points: 2,
        shift: 'lazy-doom',
        desc: 'Draw a card and read the affirmation out loud. Internalize the words.'
    }
];

// ==========================================
// TECH FLASHCARDS DATABASE
// ==========================================
const FLASHCARD_DB = {
    m1: [
        {
            title: "MBR vs GPT Disks",
            concept: "MBR (Master Boot Record) supports up to 2TB partitions and max 4 primary partitions. GPT (GUID Partition Table) supports up to 9.4 ZB partitions and up to 128 partitions, utilizing CRC for partition table protection.",
            bank: "Standardizing bank database server builds requires GPT partition tables because transaction log drives quickly scale past 2TB.",
            qa: "Q: 'Why choose GPT over MBR for enterprise storage?' A: 'GPT supports sizes beyond 2TB, provides redundancy by duplicating partition data at the end of the disk, and uses CRC headers to detect partition corruption.'",
            trouble: "If a newly attached SAN disk shows as Offline / Uninitialized in Disk Management, right-click, select Initialize, and choose GPT. Converting to GPT later requires wiping the volume unless using utility tools."
        },
        {
            title: "NTFS vs ReFS Filesystems",
            concept: "NTFS is the standard Windows filesystem with full file compression, file encryption (EFS), and fine-grained permissions (ACLs). ReFS (Resilient File System) is designed for extreme scale, featuring automatic data integrity checking via integrity streams and real-time tier optimization.",
            bank: "Financial ledger archives use ReFS to prevent bit-rot corrupting historical transaction audit data. Failover Clustering databases also run ReFS for fast cloning of VHDX files.",
            qa: "Q: 'When would you format a drive with ReFS instead of NTFS?' A: 'I would use ReFS for large Hyper-V storage pools, SQL Server backups, and file share archives because of its resilience against corruption and fast file generation.'",
            trouble: "ReFS does not support disk quotas or NTFS system file compression. If you receive an error about unsupported compression while configuring folders, verify that the underlying disk is NTFS."
        }
    ],
    m2: [
        {
            title: "GPO Processing Order (LSDOU)",
            concept: "Group Policy Objects are processed in a specific hierarchical order: Local policies, Site policies, Domain policies, and Organizational Unit (OU) policies. The last-applied policy overrides conflicting settings from earlier policies.",
            bank: "Corporate server hardening mandates security GPOs. The Domain policy sets basic password complexity, but the Infrastructure Server OU policy overrides it with stricter STIG benchmarks.",
            qa: "Q: 'If a setting is configured differently at Domain and OU levels, which takes precedence?' A: 'The OU-level policy takes precedence because it is applied last in the LSDOU cycle, overriding earlier policies.'",
            trouble: "If a policy is not applying to a server, run 'gpresult /h report.html' in PowerShell. Inspect the report to see if the GPO is blocked by an 'Inheritance Block' at the OU level, or overridden by a 'Force Enforced' GPO."
        },
        {
            title: "GPO Loopback Processing",
            concept: "Loopback processing applies GPOs based on the computer object's location rather than the user object's. It operates in two modes: Merge (combines user policies, computer wins in conflicts) and Replace (completely replaces user GPOs with computer-linked policies).",
            bank: "Terminal servers (Citrix/RDS) used by bank tellers have loopback processing enabled in Replace mode. This restricts user rights (like blocking CMD/Registry access) strictly on the server, keeping their local workstation unaffected.",
            qa: "Q: 'How do you restrict desktop configurations for administrators logging into a critical management server?' A: 'I configure a GPO linked to the server's OU, enable Loopback Processing in Replace mode, and set restriction policies under the User Configuration section.'",
            trouble: "Admin logs in and can't use tools. Check if loopback is set to 'Replace' instead of 'Merge', which stripped the admin group's user GPO management tools."
        }
    ],
    m3: [
        {
            title: "What is WSFC Quorum?",
            concept: "Quorum is the voting mechanism in Windows Server Failover Clustering (WSFC). It ensures only one set of active nodes can form a cluster, preventing a 'split-brain' scenario where two halves of a cluster run independently and write conflicting data.",
            bank: "Core SQL clusters hosting banking ledger databases utilize a File Share Witness (FSW) as the quorum vote, ensuring the cluster stays active even if a hardware link breaks.",
            qa: "Q: 'What happens to a 4-node cluster if network links split it into two 2-node segments?' A: 'If there is no witness, both halves have exactly 2 votes, which is not a majority (>50%). The entire cluster offline. If a File Share Witness exists, the segment that communicates with the witness gets the majority vote (3 votes) and remains online.'",
            trouble: "If a cluster fails to start after a multi-node crash, check quorum status in Failover Cluster Manager. You may need to force quorum start using the command: 'Start-ClusterNode -ForceQuorum'."
        },
        {
            title: "AD Pre-staging (CNO & VCO)",
            concept: "A Cluster Name Object (CNO) represents the cluster identity in Active Directory. Virtual Computer Objects (VCOs) represent cluster services like SQL Server. Pre-staging is the process of manually creating these objects in AD and delegating full permissions to the CNO.",
            bank: "Security policies in banks restrict service accounts from creating Active Directory objects directly. SysAdmins must pre-stage the CNO and VCOs before installing SQL Server Always On clusters.",
            qa: "Q: 'Why do we pre-stage AD objects for a Failover Cluster?' A: 'In hardened environments, the cluster build account does not have AD domain rights to create computers. Pre-staging objects and granting Full Control to the CNO allows cluster services to register their network names.'",
            trouble: "If a cluster resource fails to come online with a 'Resource Name Registration Failed' error, check if the VCO in AD is disabled, or if the CNO lacks 'Change Password' or 'Full Control' rights on that VCO."
        }
    ],
    m4: [
        {
            title: "VMware vSphere HA vs FT",
            concept: "vSphere High Availability (HA) protects against host hardware failures by restarting VMs on other hosts (minimizing downtime to a few minutes). Fault Tolerance (FT) runs a lock-step secondary VM on a separate host, providing zero downtime and zero data loss.",
            bank: "Critical payment processing engines use FT to ensure instant failover. Standard file servers or dev servers use HA because a 2-minute reboot is acceptable.",
            qa: "Q: 'Compare vSphere HA and Fault Tolerance.' A: 'vSphere HA restarts a VM on a new server when a host dies, causing a short reboot downtime. FT duplicates processing in real time on another host, ensuring continuous operation with zero interruption.'",
            trouble: "If you cannot enable FT on a VM, check CPU and memory requirements. FT requires dedicated high-speed networking and does not support VM snapshots or more than 4 vCPUs."
        }
    ],
    m5: [
        {
            title: "DHCP DORA Process",
            concept: "DORA stands for the 4-step handshake used by DHCP to assign IPs: Discover (client broadcasts looking for server), Offer (DHCP server offers IP), Request (client requests the offered IP), and Acknowledge (server confirms lease).",
            bank: "Teller workstations and dynamic desktop subnets use DHCP reservation mapped to MAC addresses. This ensures administrative ease while maintaining static-like IP addresses for network auditing.",
            qa: "Q: 'Explain the DHCP leasing process.' A: 'It follows the DORA workflow: Discover, Offer, Request, Acknowledge. If the client gets no Acknowledge, it falls back to APIPA (169.254.x.x).'",
            trouble: "If a workstation has an IP of 169.254.10.15, DHCP DORA failed. Check if the DHCP helper address is configured on the router/switch port, or if the DHCP scope is depleted."
        },
        {
            title: "ITIL Change Management (CHG)",
            concept: "ITIL Change Management manages the lifecycle of all system changes. The Change Advisory Board (CAB) reviews risk, backout plans, and verification steps before approving changes to production.",
            bank: "Every security patch or GPO modification in the bank requires a Change Request (CHG) ticket in ServiceNow. A roll-back plan and validation script must be attached.",
            qa: "Q: 'What information must you supply when submitting a high-risk change?' A: 'A clear description of the impact, scheduling window, validation plan, and a detailed roll-back plan if the deployment fails.'",
            trouble: "If a ServiceNow change is rejected, check if your verification commands are ambiguous. Always provide explicit PowerShell commands or logs that verify success."
        }
    ],
    m6: [
        {
            title: "The PowerShell Pipeline",
            concept: "The PowerShell pipeline (`|`) passes complete, typed .NET objects from one cmdlet to another. This differs from Unix shells, which pass text streams that require parsing.",
            bank: "Auditing user lists in a bank requires pipeline filtering. E.g., querying AD users, filtering for expired accounts, and exporting to CSV in a single line.",
            qa: "Q: 'What is the main benefit of the PowerShell pipeline?' A: 'It passes structured .NET objects instead of raw text. You can filter, sort, and select properties directly using cmdlets like Where-Object and Select-Object without text parsing.'",
            trouble: "If a pipeline command returns empty, check if you filtered properties too early. Put your `Select-Object` cmdlets at the end of the pipeline so prior steps have access to full object properties."
        },
        {
            title: "PowerShell Loop (Foreach)",
            concept: "The `foreach` block iterates over a collection of objects (e.g. server names, files, users) and performs actions on each item sequentially.",
            bank: "SysAdmins use foreach loops to query disk space across 50 database servers at 3:00 AM, outputting a consolidated status report.",
            qa: "Q: 'How do you check a service status across multiple servers in PowerShell?' A: 'I store the server names in an array and run a foreach loop using Get-Service with the -ComputerName parameter to inspect the service status.'",
            trouble: "If a foreach loop hangs, one of the servers might be offline. Implement a ping test (`Test-Connection`) inside the loop before executing commands on the remote server."
        }
    ],
    m7: [
        {
            title: "Entra ID vs On-Premises AD",
            concept: "On-Premises AD DS uses LDAP, Kerberos, and NTLM protocol structures organized in OUs. Entra ID (formerly Azure AD) is a flat, cloud identity provider utilizing modern REST APIs and protocols like OAuth 2.0, SAML, and OpenID Connect.",
            bank: "A hybrid banking infrastructure links on-premises employee profiles to cloud resources. Entra ID handles single sign-on (SSO) for cloud productivity apps.",
            qa: "Q: 'How does Entra ID differ from traditional Active Directory?' A: 'On-prem AD uses hierarchical domains and Kerberos for local authentication, while Entra ID is a cloud-based flat structure using HTTP-based security protocols like OAuth and SAML for identity federation.'",
            trouble: "If sync issues occur where new on-premises users cannot sign into Azure portals, check the Azure AD Connect synchronization engine logs for naming attribute conflicts."
        }
    ]
};

// ==========================================
// RECIPES DATABASE (PCOD/Thyroid & Lazy Friendly)
// ==========================================
const RECIPE_DB = [
    {
        title: "Power Peanut Butter & Banana Oats",
        time: "5 Mins",
        tag: "High Protein",
        pcodSafe: true,
        ingredientsKeys: ["oats", "banana", "peanut_butter"],
        ingredients: [
            "1/3 cup rolled oats (budget bulk buy)",
            "1 ripe banana (natural sweetener and potassium)",
            "1.5 tbsp peanut butter (affordable healthy fats & protein)",
            "1/2 cup water or plain milk (for soaking/cooking)"
        ],
        steps: [
            "Option A (Warm): Mix oats and water/milk in your electric rice cooker pot. Press 'Cook' and steam for 5 minutes. Stir in peanut butter and top with sliced banana.",
            "Option B (Cold Oats): Mix oats, water/milk, and peanut butter in a cup. Top with sliced banana. Let it sit in the fridge overnight and eat cold!"
        ]
    },
    {
        title: "Steam-Boiled Eggs & Fresh Spinach Salad",
        time: "10 Mins",
        tag: "Low GI (PCOD Safe)",
        pcodSafe: true,
        ingredientsKeys: ["eggs", "spinach"],
        ingredients: [
            "2 eggs (cheap, complete protein source)",
            "1 cup fresh spinach leaves (thoroughly washed)",
            "1/2 cup water (for steaming in the cooker)",
            "A pinch of salt & pepper"
        ],
        steps: [
            "Pour 1/2 cup water into the bottom of your electric rice cooker pot.",
            "Place eggs inside directly. Close the lid, press 'Cook', and steam for 8-10 minutes.",
            "Carefully remove eggs, peel and slice them. Serve over a bed of fresh spinach, seasoned with salt and pepper."
        ]
    },
    {
        title: "One-Pot Rice Cooker Lentils & Rice",
        time: "10 Mins prep",
        tag: "High Protein",
        pcodSafe: true,
        ingredientsKeys: ["rice_lentils"],
        ingredients: [
            "1/2 cup rice",
            "1/2 cup red/yellow lentils (dal - extremely cheap protein)",
            "2 cups water",
            "A pinch of salt & pepper"
        ],
        steps: [
            "Wash the rice and lentils together under water.",
            "Place them into the electric rice cooker pot. Add 2 cups of water and salt.",
            "Close the lid and press 'Cook'. The cooker will automatically turn off or switch to warm when done (~15 mins). Enjoy a warm, comforting protein bowl."
        ]
    },
    {
        title: "Steamed Sesame Tofu & Broccoli (One-Pot)",
        time: "10 Mins",
        tag: "Low GI (PCOD Safe)",
        pcodSafe: true,
        ingredientsKeys: ["tofu", "broccoli"],
        ingredients: [
            "1/2 block firm tofu, sliced (budget protein source)",
            "1 cup broccoli florets",
            "3 tbsp water (for steaming)",
            "1 tbsp soy sauce & a drop of sesame oil"
        ],
        steps: [
            "Pour 3 tablespoons water into the bottom of your electric rice cooker pot.",
            "Place broccoli florets and tofu slices in the pot.",
            "Close the lid, press 'Cook', and let steam for 5 minutes until broccoli is tender and bright green.",
            "Plate it, drizzle soy sauce and sesame oil. Done!"
        ]
    },
    {
        title: "Green Energy Spinach & Banana Smoothie",
        time: "5 Mins",
        tag: "Low GI (PCOD Safe)",
        pcodSafe: true,
        ingredientsKeys: ["spinach", "banana"],
        ingredients: [
            "1 cup fresh spinach leaves (cheap vitamins)",
            "1 ripe banana (natural sweetener)",
            "1/2 cup water or plain milk"
        ],
        steps: [
            "Rinse spinach leaves thoroughly.",
            "Place spinach, sliced banana, and water/milk into your juicer/blender attachment.",
            "Blend on high for 45 seconds until bright green. Drink up for cheap iron and energy!"
        ]
    },
    {
        title: "Savory Cucumber & Plain Yogurt Cooler",
        time: "5 Mins",
        tag: "Low GI (PCOD Safe)",
        pcodSafe: true,
        ingredientsKeys: ["yogurt", "cucumber"],
        ingredients: [
            "1 cup plain yogurt (cheap gut-friendly calcium)",
            "1/2 cucumber, sliced or grated",
            "A pinch of salt & pepper"
        ],
        steps: [
            "Spoon plain yogurt into a bowl.",
            "Fold in the sliced or grated cucumber.",
            "Season with salt and pepper. Excellent cooling, low-calorie snack."
        ]
    }
];

// ==========================================
// AFFIRMATIONS DATABASE
// ==========================================
const AFFIRMATIONS = [
    { text: "I am in the process of becoming the best version of myself. I choose growth over comfort.", category: "Growth" },
    { text: "My energy is valuable. I swap mindless consumption for actions that fuel my brain and body.", category: "Detox" },
    { text: "I do not need to be perfect every day. Every small quest I complete builds my future.", category: "Self-Care" },
    { text: "I am fully capable of mastering complex tech concepts. My mind is sharp and focused.", category: "Career" },
    { text: "I nourish my body with water, healthy food, and low-impact movements that respect my health.", category: "Health" },
    { text: "I manifest career opportunities that align with my skills and elevate my financial independence.", category: "Manifestation" }
];

// ==========================================
// APP INITIAL STATE & STORAGE
// ==========================================
let state = {
    level: 1,
    xp: 0,
    stats: {
        vit: 0,
        int: 0,
        spi: 0,
        alc: 0,
        wea: 0,
        cha: 0
    },
    activeQuests: [],
    journalDraft: "",
    unlockedAchievements: [],
    fitness: {
        steps: 0,
        lastCompletedDate: null,
        lastCheckedDate: null
    },
    lifeRatings: {
        intellect: 1,
        vitality: 1,
        alchemy: 1,
        spirit: 1,
        wealth: 1,
        charisma: 1
    },
    activeHobby: 'crochet',
    lifeFocus: "",
    lifeGratitude: "",
    lastJournalSaveDate: null,
    completedCoreDailies: {
        study: null,
        yoga: null
    }
};

// Load state from local storage
function loadState() {
    const saved = localStorage.getItem('aura_hub_state');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            state = {
                ...state,
                ...parsed,
                stats: { ...state.stats, ...parsed.stats },
                lifeRatings: { ...state.lifeRatings, ...parsed.lifeRatings },
                completedCoreDailies: { ...state.completedCoreDailies, ...parsed.completedCoreDailies }
            };
        } catch (e) {
            console.error("Error reading saved state, starting fresh", e);
        }
    }
}

// Save state to local storage
function saveState() {
    localStorage.setItem('aura_hub_state', JSON.stringify(state));
}

// ==========================================
// XP & STAT LEVEL LOGIC
// ==========================================
const XP_PER_LEVEL = 100;

function addXP(amount, statType) {
    state.xp += amount;
    if (statType && state.stats[statType] !== undefined) {
        state.stats[statType] += 1;
    }
    
    // Check level up
    let levelUpOccurred = false;
    while (state.xp >= XP_PER_LEVEL) {
        state.xp -= XP_PER_LEVEL;
        state.level += 1;
        levelUpOccurred = true;
    }
    
    saveState();
    updateUI();
    
    if (levelUpOccurred) {
        synth.playLevelUp();
        showAchievementToast("👑 Level Up!", `You reached Aura Level ${state.level}! Keep shining.`);
        triggerConfettiStorm();
    } else {
        synth.playSuccess();
    }
}

// Calculate Title tier
function getAuraTier(level) {
    if (level >= 15) return "IT Girl Legend";
    if (level >= 10) return "Aura High-Priestess";
    if (level >= 5) return "Glowing Adept";
    return "Dreamer";
}

// Update DOM elements
function updateUI() {
    document.getElementById('aura-level').textContent = state.level;
    document.getElementById('aura-tier').textContent = getAuraTier(state.level);
    
    document.getElementById('stat-vit').textContent = state.stats.vit;
    document.getElementById('stat-int').textContent = state.stats.int;
    document.getElementById('stat-spi').textContent = state.stats.spi;
    document.getElementById('stat-alc').textContent = state.stats.alc;
    
    // Support the new stats in the DOM
    const statWea = document.getElementById('stat-wea');
    if (statWea) statWea.textContent = state.stats.wea || 0;
    const statCha = document.getElementById('stat-cha');
    if (statCha) statCha.textContent = state.stats.cha || 0;
    
    document.getElementById('current-xp').textContent = state.xp;
    document.getElementById('next-level-xp').textContent = XP_PER_LEVEL;
    
    const xpPercent = Math.min(100, Math.max(0, (state.xp / XP_PER_LEVEL) * 100));
    document.getElementById('xp-fill').style.width = `${xpPercent}%`;
    
    // Render Fitness Core Path
    renderFitnessUI();
    
    renderActiveQuests();
    
    // Render Life Hub details if functions are defined
    if (typeof renderHobbyQuest === 'function') renderHobbyQuest();
    if (typeof renderDailyCoreQuestsUI === 'function') renderDailyCoreQuestsUI();
}

// ==========================================
// QUEST BOARD LOGIC
// ==========================================
let currentShiftFilter = 'off-day';

function renderActiveQuests() {
    const slotsContainer = document.getElementById('active-slots');
    slotsContainer.innerHTML = '';
    
    // Fill up to 3 slots
    for (let i = 0; i < 3; i++) {
        const quest = state.activeQuests[i];
        if (quest) {
            const div = document.createElement('div');
            div.className = 'active-quest-item';
            div.innerHTML = `
                <div class="quest-info-block">
                    <span class="quest-tag">${quest.category}</span>
                    <span class="quest-title-text">${quest.title}</span>
                    <span class="quest-reward-text">+${quest.xp} XP / +1 ${quest.stat.toUpperCase()}</span>
                </div>
                <div class="quest-actions">
                    <button class="quest-action-btn btn-complete" onclick="completeQuest('${quest.id}')" title="Complete Quest">
                        <i class="fa-solid fa-check"></i>
                    </button>
                    <button class="quest-action-btn btn-abandon" onclick="abandonQuest('${quest.id}')" title="Abandon Quest">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            `;
            slotsContainer.appendChild(div);
        } else {
            const empty = document.createElement('div');
            empty.className = 'empty-slot';
            empty.textContent = 'Empty Slot';
            slotsContainer.appendChild(empty);
        }
    }
    
    renderAvailableQuests();
}

function renderAvailableQuests() {
    const listContainer = document.getElementById('available-quests');
    listContainer.innerHTML = '';
    
    // Filter available quests by shift filter, and exclude currently active ones
    const filtered = QUEST_DB.filter(q => q.shift === currentShiftFilter && !state.activeQuests.some(aq => aq.id === q.id));
    
    filtered.forEach(quest => {
        const div = document.createElement('div');
        div.className = 'quest-card';
        div.onclick = (e) => {
            // Only add if not clicking inside action button
            if (!e.target.closest('.btn-add-quest')) {
                addQuestToActive(quest.id);
            }
        };
        div.innerHTML = `
            <div class="quest-info-block">
                <span class="quest-tag">${quest.category}</span>
                <span class="quest-title-text">${quest.title}</span>
                <span class="quest-reward-text">+${quest.xp} XP</span>
            </div>
            <button class="btn-add-quest" onclick="addQuestToActive('${quest.id}'); event.stopPropagation();" title="Add to Inventory">
                <i class="fa-solid fa-plus"></i>
            </button>
        `;
        listContainer.appendChild(div);
    });
}

window.addQuestToActive = function(questId) {
    synth.playClick();
    if (state.activeQuests.length >= 3) {
        showAchievementToast("⚠️ Inventory Full", "You can only track 3 active quests at once! Complete or abandon one first.");
        return;
    }
    
    const quest = QUEST_DB.find(q => q.id === questId);
    if (quest && !state.activeQuests.some(q => q.id === questId)) {
        state.activeQuests.push(quest);
        saveState();
        updateUI();
    }
};

window.completeQuest = function(questId) {
    const idx = state.activeQuests.findIndex(q => q.id === questId);
    if (idx > -1) {
        const quest = state.activeQuests[idx];
        state.activeQuests.splice(idx, 1);
        
        // Add rewards
        addXP(quest.xp, quest.stat);
        
        // Spawn particle effects at the click target
        const btn = document.querySelector(`.btn-complete`);
        if (btn) {
            const rect = btn.getBoundingClientRect();
            spawnConfetti(rect.left + rect.width/2, rect.top + rect.height/2);
        }
        
        // Trigger achievements
        checkAchievements(questId);
    }
};

window.abandonQuest = function(questId) {
    synth.playClick();
    const idx = state.activeQuests.findIndex(q => q.id === questId);
    if (idx > -1) {
        state.activeQuests.splice(idx, 1);
        saveState();
        updateUI();
    }
};

// ==========================================
// STUDY DECK LOGIC (Tech Oracle)
// ==========================================
let currentModule = 'm3'; // Default Failover Clustering
let currentCardIndex = 0;
let isFlipped = false;

function loadStudyCard() {
    const deck = FLASHCARD_DB[currentModule];
    const card = deck[currentCardIndex];
    const cardEl = document.getElementById('main-flashcard');
    
    isFlipped = false;
    cardEl.classList.remove('flipped');
    
    document.getElementById('card-front-title').textContent = card.title;
    
    // Map tag names
    let tag = "Tech Oracle";
    if (currentModule === 'm1') tag = "Module 1: Server Core";
    else if (currentModule === 'm2') tag = "Module 2: Active Directory";
    else if (currentModule === 'm3') tag = "Module 3: Failover Clustering";
    else if (currentModule === 'm4') tag = "Module 4: VMware/Hyper-V";
    else if (currentModule === 'm5') tag = "Module 5: ITIL & ServiceNow";
    else if (currentModule === 'm6') tag = "Module 6: PowerShell Automation";
    else if (currentModule === 'm7') tag = "Module 7: Azure Cloud";
    
    document.getElementById('card-front-tag').textContent = tag;
    
    // Back content
    document.getElementById('card-concept').textContent = card.concept;
    document.getElementById('card-bank').textContent = card.bank;
    document.getElementById('card-qa').textContent = card.qa;
    document.getElementById('card-trouble').textContent = card.trouble;
    
    document.getElementById('deck-counter').textContent = `${currentCardIndex + 1} / ${deck.length}`;
}

// Initialize Tech Cards
const moduleSelect = document.getElementById('tech-module-select');
moduleSelect.addEventListener('change', (e) => {
    synth.playClick();
    currentModule = e.target.value;
    currentCardIndex = 0;
    loadStudyCard();
});

document.getElementById('main-flashcard').addEventListener('click', () => {
    synth.playClick();
    isFlipped = !isFlipped;
    document.getElementById('main-flashcard').classList.toggle('flipped', isFlipped);
});

document.getElementById('prev-card-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    synth.playClick();
    const deck = FLASHCARD_DB[currentModule];
    currentCardIndex = (currentCardIndex - 1 + deck.length) % deck.length;
    loadStudyCard();
});

document.getElementById('next-card-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    synth.playClick();
    const deck = FLASHCARD_DB[currentModule];
    currentCardIndex = (currentCardIndex + 1) % deck.length;
    loadStudyCard();
});

document.getElementById('study-complete-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    addXP(15, 'int');
    const rect = e.target.getBoundingClientRect();
    spawnConfetti(rect.left + rect.width/2, rect.top + rect.height/2);
    showAchievementToast("🧠 Study Point Unlocked", "You earned +15 Intellect XP!");
});

// ==========================================
// CHESS PUZZLE WIDGET (Mind Arena)
// ==========================================
const CHESS_PUZZLES = [
    {
        id: 'chess_1',
        instructions: "Black to play. Click the square for the winning checkmate in 1!",
        scenario: "Your Black Queen on h3 is ready to strike, supported by your Bishop on d5. Find the checkmate square.",
        board: [
            ['e', 'e', 'e', 'e', 'e', 'e', 'k', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'b', 'e', 'e', 'e', 'e'], // Black Bishop on d5 (col 3)
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'q'], // Black Queen on h3 (col 7)
            ['e', 'e', 'e', 'e', 'e', 'P', 'e', 'P'], // White Pawns on f2, h2. g2 (col 6) is empty
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'K']  // White King on h1 (col 7)
        ],
        targetRow: 6, // 7th row (0-indexed = 6) -> rank 2
        targetCol: 6, // g-file (0-indexed = 6) -> g2
        pieces: {
            'k': '♚', 'b': '♝', 'q': '♛',
            'P': '♙', 'K': '♔', 'e': ''
        }
    },
    {
        id: 'chess_2',
        instructions: "White to play. Click the square to execute a Knight Fork on King and Rook!",
        scenario: "Your White Knight on d5 can double-attack the Black King on e8 and Black Rook on a8. Where does it jump?",
        board: [
            ['r', 'e', 'e', 'e', 'k', 'e', 'e', 'e'], // Black Rook on a8 (col 0), King on e8 (col 4)
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'], // c7 (row 1, col 2) is empty
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'N', 'e', 'e', 'e', 'e'], // White Knight on d5 (col 3)
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'K', 'e', 'e', 'e']  // White King on e1
        ],
        targetRow: 1, // 2nd row (0-indexed = 1) -> rank 7
        targetCol: 2, // c-file (0-indexed = 2) -> c7
        pieces: {
            'r': '♜', 'k': '♚', 'N': '♘', 'K': '♔', 'e': ''
        }
    },
    {
        id: 'chess_3',
        instructions: "White to play. Find the back-rank checkmate target square!",
        scenario: "The Black King on g8 is trapped behind its own pawns. Slide your Rook on a1 to the back rank.",
        board: [
            ['e', 'e', 'e', 'e', 'e', 'e', 'k', 'e'], // target a8 (col 0) is empty, King on g8 (col 6)
            ['e', 'e', 'e', 'e', 'e', 'p', 'p', 'p'], // Black Pawns on f7, g7, h7
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['e', 'e', 'e', 'e', 'e', 'e', 'e', 'e'],
            ['R', 'e', 'e', 'e', 'K', 'e', 'e', 'e']  // White Rook on a1 (col 0)
        ],
        targetRow: 0, // 1st row (0-indexed = 0) -> rank 8
        targetCol: 0, // a-file (0-indexed = 0) -> a8
        pieces: {
            'k': '♚', 'p': '♟', 'R': '♖', 'K': '♔', 'e': ''
        }
    }
];

let activeChessPuzzleIndex = 0;
let chessSolved = false;

function loadChessPuzzle() {
    const boardEl = document.getElementById('mini-chess-board');
    boardEl.innerHTML = '';
    
    chessSolved = false;
    document.getElementById('chess-feedback').textContent = '';
    document.getElementById('chess-feedback').className = 'feedback-msg';
    document.getElementById('chess-reset-btn').style.display = 'none';
    
    const puzzle = CHESS_PUZZLES[activeChessPuzzleIndex];
    document.getElementById('chess-instructions').textContent = puzzle.instructions;
    document.getElementById('chess-scenario').textContent = puzzle.scenario;
    
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const square = document.createElement('div');
            const isLight = (r + c) % 2 === 0;
            square.className = `chess-square ${isLight ? 'light' : 'dark'}`;
            
            const coord = files[c] + ranks[r];
            square.setAttribute('data-coord', coord);
            
            // Add piece text
            const pieceCode = puzzle.board[r][c];
            const pieceText = document.createElement('span');
            pieceText.style.zIndex = "2";
            pieceText.textContent = puzzle.pieces[pieceCode] || '';
            square.appendChild(pieceText);
            
            // Add coordinate label overlay
            const coordSpan = document.createElement('span');
            coordSpan.className = 'square-coord';
            coordSpan.textContent = coord;
            square.appendChild(coordSpan);
            
            square.onclick = () => {
                if (chessSolved) return;
                
                // Clear any highlights
                document.querySelectorAll('.chess-square').forEach(s => s.classList.remove('hint-highlight'));
                
                if (r === puzzle.targetRow && c === puzzle.targetCol) {
                    chessSolved = true;
                    document.getElementById('chess-feedback').textContent = "✨ Correct Move! Tactic Successful!";
                    document.getElementById('chess-feedback').className = "feedback-msg correct";
                    square.classList.add('correct-target');
                    
                    addXP(15, 'int');
                    showAchievementToast("♟️ Chess Tactic Solved", "Earned +15 Intellect XP!");
                    
                    document.getElementById('chess-reset-btn').style.display = 'inline-block';
                    
                    checkQuestCompletionTrigger('solve_chess');
                } else {
                    synth.playClick();
                    document.getElementById('chess-feedback').textContent = "❌ Not quite the best move. Try again!";
                    document.getElementById('chess-feedback').className = "feedback-msg incorrect";
                }
            };
            
            boardEl.appendChild(square);
        }
    }
}

// Hint Button Listener
document.getElementById('chess-hint-btn').onclick = () => {
    synth.playClick();
    const puzzle = CHESS_PUZZLES[activeChessPuzzleIndex];
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    const coord = files[puzzle.targetCol] + ranks[puzzle.targetRow];
    
    const targetSquare = document.querySelector(`[data-coord="${coord}"]`);
    if (targetSquare) {
        targetSquare.classList.add('hint-highlight');
        setTimeout(() => {
            targetSquare.classList.remove('hint-highlight');
        }, 3000);
    }
    
    let textTip = "";
    if (puzzle.id === 'chess_1') textTip = "Move your Black Queen on h3 to capture/land on g2!";
    if (puzzle.id === 'chess_2') textTip = "Jump your White Knight on d5 to the c7 square!";
    if (puzzle.id === 'chess_3') textTip = "Slide your White Rook on a1 straight up to the a8 square!";
    
    document.getElementById('chess-feedback').textContent = `💡 Hint: ${textTip}`;
    document.getElementById('chess-feedback').className = "feedback-msg";
};

document.getElementById('chess-reset-btn').addEventListener('click', () => {
    synth.playClick();
    activeChessPuzzleIndex = (activeChessPuzzleIndex + 1) % CHESS_PUZZLES.length;
    loadChessPuzzle();
});

// ==========================================
// MEMORY GRID WIDGET (Mind Arena)
// ==========================================
let memoryLevel = 1;
let memoryPattern = [];
let userClicks = [];
let gameInProgress = false;
let showingPattern = false;

function generateMemoryPattern() {
    const size = 16;
    const count = 3 + Math.floor(memoryLevel / 2); // Pattern length increases
    memoryPattern = [];
    userClicks = [];
    
    while (memoryPattern.length < count) {
        const rand = Math.floor(Math.random() * size);
        if (!memoryPattern.includes(rand)) {
            memoryPattern.push(rand);
        }
    }
}

function showMemoryPattern() {
    showingPattern = true;
    let idx = 0;
    const tiles = document.querySelectorAll('.memory-tile');
    
    // Disable clicks during display
    document.getElementById('memory-feedback').textContent = "Observe the pattern...";
    document.getElementById('memory-feedback').className = "feedback-msg";
    
    const interval = setInterval(() => {
        if (idx < memoryPattern.length) {
            const tileIdx = memoryPattern[idx];
            const tile = tiles[tileIdx];
            tile.classList.add('active-show');
            setTimeout(() => {
                tile.classList.remove('active-show');
            }, 500);
            idx++;
        } else {
            clearInterval(interval);
            showingPattern = false;
            document.getElementById('memory-feedback').textContent = "Repeat the pattern!";
        }
    }, 800);
}

function handleTileClick(tileIndex, tileEl) {
    if (!gameInProgress || showingPattern) return;
    
    userClicks.push(tileIndex);
    const expected = memoryPattern[userClicks.length - 1];
    
    if (tileIndex === expected) {
        tileEl.classList.add('correct-click');
        setTimeout(() => tileEl.classList.remove('correct-click'), 300);
        
        // Checked all?
        if (userClicks.length === memoryPattern.length) {
            document.getElementById('memory-feedback').textContent = "🎉 Match! Leveling up...";
            document.getElementById('memory-feedback').className = "feedback-msg correct";
            memoryLevel++;
            document.getElementById('memory-score').textContent = `Level: ${memoryLevel}`;
            
            addXP(10, 'int');
            
            setTimeout(() => {
                nextMemoryRound();
            }, 1000);
        }
    } else {
        tileEl.classList.add('wrong-click');
        setTimeout(() => tileEl.classList.remove('wrong-click'), 300);
        
        document.getElementById('memory-feedback').textContent = "❌ Wrong tile! Starting over...";
        document.getElementById('memory-feedback').className = "feedback-msg incorrect";
        memoryLevel = 1;
        document.getElementById('memory-score').textContent = `Level: 1`;
        gameInProgress = false;
        document.getElementById('start-memory-btn').textContent = "Restart Game";
    }
}

function initMemoryBoard() {
    const board = document.getElementById('memory-board');
    board.innerHTML = '';
    for (let i = 0; i < 16; i++) {
        const tile = document.createElement('div');
        tile.className = 'memory-tile';
        tile.onclick = () => handleTileClick(i, tile);
        board.appendChild(tile);
    }
}

function nextMemoryRound() {
    generateMemoryPattern();
    showMemoryPattern();
}

document.getElementById('start-memory-btn').addEventListener('click', () => {
    synth.playClick();
    gameInProgress = true;
    initMemoryBoard();
    nextMemoryRound();
});

// Switch sub-tabs in Mind Arena
document.getElementById('btn-chess-game').addEventListener('click', () => {
    document.getElementById('btn-chess-game').classList.add('active');
    document.getElementById('btn-memory-game').classList.remove('active');
    document.getElementById('btn-focus-timer').classList.remove('active');
    document.getElementById('chess-arena-widget').style.display = 'block';
    document.getElementById('memory-grid-widget').style.display = 'none';
    document.getElementById('focus-timer-widget').style.display = 'none';
});

document.getElementById('btn-memory-game').addEventListener('click', () => {
    document.getElementById('btn-chess-game').classList.remove('active');
    document.getElementById('btn-memory-game').classList.add('active');
    document.getElementById('btn-focus-timer').classList.remove('active');
    document.getElementById('chess-arena-widget').style.display = 'none';
    document.getElementById('memory-grid-widget').style.display = 'block';
    document.getElementById('focus-timer-widget').style.display = 'none';
    initMemoryBoard();
});

document.getElementById('btn-focus-timer').addEventListener('click', () => {
    document.getElementById('btn-chess-game').classList.remove('active');
    document.getElementById('btn-memory-game').classList.remove('active');
    document.getElementById('btn-focus-timer').classList.add('active');
    document.getElementById('chess-arena-widget').style.display = 'none';
    document.getElementById('memory-grid-widget').style.display = 'none';
    document.getElementById('focus-timer-widget').style.display = 'block';
});

// ==========================================
// POMODORO FOCUS TIMER & SOUNDS LOGIC
// ==========================================
let pomoDuration = 25; // in minutes
let pomoTimeRemaining = pomoDuration * 60; // in seconds
let pomoInterval = null;
let pomoRunning = false;

const pomoMinutesEl = document.getElementById('pomo-minutes');
const pomoSecondsEl = document.getElementById('pomo-seconds');
const pomoStartBtn = document.getElementById('pomo-start-btn');
const pomoPauseBtn = document.getElementById('pomo-pause-btn');
const pomoResetBtn = document.getElementById('pomo-reset-btn');

function updatePomoDisplay() {
    const mins = Math.floor(pomoTimeRemaining / 60);
    const secs = pomoTimeRemaining % 60;
    pomoMinutesEl.textContent = String(mins).padStart(2, '0');
    pomoSecondsEl.textContent = String(secs).padStart(2, '0');
}

function startPomoTimer() {
    if (pomoRunning) return;
    synth.playClick();
    
    // Resume context if Web Audio API was suspended
    synth.init();
    if (synth.ctx && synth.ctx.state === 'suspended') {
        synth.ctx.resume();
    }
    
    pomoRunning = true;
    pomoStartBtn.style.display = 'none';
    pomoPauseBtn.style.display = 'inline-block';
    
    pomoInterval = setInterval(() => {
        pomoTimeRemaining--;
        if (pomoTimeRemaining < 0) {
            clearInterval(pomoInterval);
            pomoInterval = null;
            pomoRunning = false;
            
            synth.playSuccess();
            addXP(15, 'int');
            showAchievementToast("⏱️ Focus Session Complete!", "Awesome work! You earned +15 Intellect XP!");
            triggerConfettiStorm();
            
            // Reset to preset duration
            pomoTimeRemaining = pomoDuration * 60;
            pomoStartBtn.style.display = 'inline-block';
            pomoPauseBtn.style.display = 'none';
        }
        updatePomoDisplay();
    }, 1000);
}

function pausePomoTimer() {
    if (!pomoRunning) return;
    synth.playClick();
    
    clearInterval(pomoInterval);
    pomoInterval = null;
    pomoRunning = false;
    
    pomoStartBtn.style.display = 'inline-block';
    pomoPauseBtn.style.display = 'none';
}

function resetPomoTimer() {
    synth.playClick();
    
    clearInterval(pomoInterval);
    pomoInterval = null;
    pomoRunning = false;
    
    pomoTimeRemaining = pomoDuration * 60;
    updatePomoDisplay();
    
    pomoStartBtn.style.display = 'inline-block';
    pomoPauseBtn.style.display = 'none';
}

function setPomoDuration(minutes, presetBtn) {
    clearInterval(pomoInterval);
    pomoInterval = null;
    pomoRunning = false;
    
    pomoDuration = minutes;
    pomoTimeRemaining = pomoDuration * 60;
    updatePomoDisplay();
    
    pomoStartBtn.style.display = 'inline-block';
    pomoPauseBtn.style.display = 'none';
    
    // Update active class on preset buttons
    document.querySelectorAll('.pomo-presets .sub-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    presetBtn.classList.add('active');
}

// Hook up timer controls
if (pomoStartBtn) pomoStartBtn.addEventListener('click', startPomoTimer);
if (pomoPauseBtn) pomoPauseBtn.addEventListener('click', pausePomoTimer);
if (pomoResetBtn) pomoResetBtn.addEventListener('click', resetPomoTimer);

// Hook up preset buttons
const preset25 = document.getElementById('pomo-preset-25');
const preset5 = document.getElementById('pomo-preset-5');
const preset15 = document.getElementById('pomo-preset-15');

if (preset25) preset25.addEventListener('click', () => setPomoDuration(25, preset25));
if (preset5) preset5.addEventListener('click', () => setPomoDuration(5, preset5));
if (preset15) preset15.addEventListener('click', () => setPomoDuration(15, preset15));

// Soundscape integration
const soundMuteBtn = document.getElementById('bg-sound-mute');
const soundRainBtn = document.getElementById('bg-sound-rain');
const soundHumBtn = document.getElementById('bg-sound-hum');
const volumeSlider = document.getElementById('sound-volume');

function selectBgSound(type, btn) {
    // Update active class on sound buttons
    document.getElementById('bg-sound-mute').classList.remove('active');
    document.getElementById('bg-sound-rain').classList.remove('active');
    document.getElementById('bg-sound-hum').classList.remove('active');
    btn.classList.add('active');
    
    // Control synth ambient playback
    synth.stopAmbient();
    if (type === 'rain') {
        synth.playRain();
    } else if (type === 'hum') {
        synth.playHum();
    }
}

if (soundMuteBtn) soundMuteBtn.addEventListener('click', () => selectBgSound('mute', soundMuteBtn));
if (soundRainBtn) soundRainBtn.addEventListener('click', () => selectBgSound('rain', soundRainBtn));
if (soundHumBtn) soundHumBtn.addEventListener('click', () => selectBgSound('hum', soundHumBtn));

if (volumeSlider) {
    volumeSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) / 100;
        synth.setVolume(val);
    });
}

// ==========================================
// MEAL ALCHEMIST LOGIC
// ==========================================
let filterSpeed = 'any';
let filterDiet = 'any';

document.getElementById('generate-recipe-btn').addEventListener('click', (e) => {
    const rawInput = document.getElementById('pantry-text-input').value.toLowerCase();
    const selectedKeys = rawInput.split(/[\s,]+/).map(k => k.trim()).filter(k => k.length > 0);
    
    let filtered = RECIPE_DB;
    let pantryWarning = false;
    
    // Filter by selected text keywords
    if (selectedKeys.length > 0) {
        const matches = RECIPE_DB.filter(r => r.ingredientsKeys.some(key => selectedKeys.includes(key)));
        if (matches.length > 0) {
            filtered = matches;
        } else {
            pantryWarning = true;
        }
    }
    
    // Apply speed filter
    if (filterSpeed !== 'any') {
        const speedVal = parseInt(filterSpeed);
        const speedMatches = filtered.filter(r => parseInt(r.time) <= speedVal);
        if (speedMatches.length > 0) {
            filtered = speedMatches;
        }
    }
    
    // Apply diet focus filter
    if (filterDiet !== 'any') {
        let dietMatches = [];
        if (filterDiet === 'high-protein') {
            dietMatches = filtered.filter(r => r.tag === 'High Protein');
        } else if (filterDiet === 'low-gi') {
            dietMatches = filtered.filter(r => r.tag === 'Low GI (PCOD Safe)');
        }
        if (dietMatches.length > 0) {
            filtered = dietMatches;
        }
    }
    
    const recipe = filtered[Math.floor(Math.random() * filtered.length)];
    
    // Render Recipe Card
    document.getElementById('recipe-display').style.display = 'block';
    
    if (pantryWarning) {
        document.getElementById('recipe-title').innerHTML = `<span style="font-size:0.75rem; color:#fca5a5; display:block; margin-bottom:4px;">⚠️ No recipes matched your keywords, showing budget idea:</span> ${recipe.title}`;
    } else if (selectedKeys.length > 0) {
        document.getElementById('recipe-title').innerHTML = `<span style="font-size:0.75rem; color:var(--accent-lavender); display:block; margin-bottom:4px;">✨ Match Found for your Pantry:</span> ${recipe.title}`;
    } else {
        document.getElementById('recipe-title').textContent = recipe.title;
    }
    
    document.getElementById('recipe-time').textContent = recipe.time;
    document.getElementById('recipe-tag').textContent = recipe.tag;
    
    // Render Ingredients
    const ingContainer = document.getElementById('recipe-ingredients');
    ingContainer.innerHTML = '';
    recipe.ingredients.forEach(ing => {
        const li = document.createElement('li');
        li.textContent = ing;
        ingContainer.appendChild(li);
    });
    
    // Render Steps
    const stepsContainer = document.getElementById('recipe-steps');
    stepsContainer.innerHTML = '';
    recipe.steps.forEach(step => {
        const li = document.createElement('li');
        li.textContent = step;
        stepsContainer.appendChild(li);
    });
    
    // Reward XP
    addXP(10, 'alc');
    const rect = e.target.getBoundingClientRect();
    spawnConfetti(rect.left + rect.width/2, rect.top + rect.height/2);
    showAchievementToast("🍳 Recipe Brewed!", "+10 Alchemy XP. Remember to eat!");
    
    // Check active quest matching this
    checkQuestCompletionTrigger('cook_recipe');
});

// Add listeners to recipe filters
document.querySelectorAll('[data-speed]').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('[data-speed]').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        filterSpeed = e.target.dataset.speed;
    });
});

document.querySelectorAll('[data-diet]').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('[data-diet]').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        filterDiet = e.target.dataset.diet;
    });
});

// ==========================================
// ORACLE & BREATH GUIDE LOGIC
// ==========================================
let cardDrawn = false;

document.getElementById('draw-card-btn').addEventListener('click', () => {
    const cardEl = document.getElementById('oracle-card');
    synth.playClick();
    
    cardDrawn = !cardDrawn;
    if (cardDrawn) {
        // Draw new affirmation
        const rand = AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)];
        document.getElementById('affirmation-text').textContent = `"${rand.text}"`;
        document.getElementById('affirmation-category').textContent = `Focus: ${rand.category}`;
        cardEl.classList.add('flipped');
        
        // Add XP
        addXP(10, 'spi');
        showAchievementToast("✨ Affirmation Drawn", "You drawn a positive aura guide! (+10 Spirit XP)");
    } else {
        cardEl.classList.remove('flipped');
    }
});

// Guided Breathing
let breathingInterval = null;
let breathCount = 0;
let breathState = 'ready'; // ready, inhale, hold, exhale

const breathCircle = document.getElementById('breath-circle');
const breathStatus = document.getElementById('breath-status');
const breathTimer = document.getElementById('breath-timer');

function startBreathingCycle() {
    synth.playClick();
    document.getElementById('start-breath-btn').style.display = 'none';
    document.getElementById('stop-breath-btn').style.display = 'inline-block';
    
    breathCount = 4; // Start 4-second counts
    breathState = 'inhale';
    updateBreathUI();
    
    breathingInterval = setInterval(() => {
        breathCount--;
        if (breathCount <= 0) {
            // State transitions
            if (breathState === 'inhale') {
                breathState = 'hold';
                breathCount = 4;
            } else if (breathState === 'hold') {
                breathState = 'exhale';
                breathCount = 4;
            } else if (breathState === 'exhale') {
                breathState = 'inhale';
                breathCount = 4;
                // Award XP every full cycle
                addXP(5, 'spi');
            }
        }
        updateBreathUI();
    }, 1000);
}

function updateBreathUI() {
    breathTimer.textContent = `${breathCount}s`;
    
    // Remove all classes
    breathCircle.classList.remove('inhale', 'hold', 'exhale');
    
    if (breathState === 'inhale') {
        breathStatus.textContent = "Inhale Deeply";
        breathCircle.classList.add('inhale');
    } else if (breathState === 'hold') {
        breathStatus.textContent = "Hold Breath";
        breathCircle.classList.add('hold');
    } else if (breathState === 'exhale') {
        breathStatus.textContent = "Exhale Slow";
        breathCircle.classList.add('exhale');
    }
}

function stopBreathingCycle() {
    synth.playClick();
    clearInterval(breathingInterval);
    breathingInterval = null;
    breathState = 'ready';
    breathTimer.textContent = '4s';
    breathStatus.textContent = 'Ready';
    breathCircle.classList.remove('inhale', 'hold', 'exhale');
    
    document.getElementById('start-breath-btn').style.display = 'inline-block';
    document.getElementById('stop-breath-btn').style.display = 'none';
}

document.getElementById('start-breath-btn').addEventListener('click', startBreathingCycle);
document.getElementById('stop-breath-btn').addEventListener('click', stopBreathingCycle);

// Future Self Letter
document.getElementById('save-journal-btn').addEventListener('click', (e) => {
    const text = document.getElementById('future-journal').value;
    state.journalDraft = text;
    saveState();
    
    addXP(10, 'spi');
    const rect = e.target.getBoundingClientRect();
    spawnConfetti(rect.left + rect.width/2, rect.top + rect.height/2);
    
    const status = document.getElementById('journal-saved-status');
    status.textContent = "✨ Manifestations anchored & saved locally!";
    setTimeout(() => {
        status.textContent = "Draft saved locally.";
    }, 3000);
});

// Load saved journal draft
function initJournal() {
    if (state.journalDraft) {
        document.getElementById('future-journal').value = state.journalDraft;
    }
}

// ==========================================
// QUEST BOARD SHIFT TRIGGERS
// ==========================================
document.querySelectorAll('[data-shift]').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('[data-shift]').forEach(b => b.classList.remove('active'));
        
        // Target might be the icon or text, grab parent btn if needed
        const btnTarget = e.target.closest('[data-shift]');
        btnTarget.classList.add('active');
        currentShiftFilter = btnTarget.dataset.shift;
        
        renderAvailableQuests();
    });
});

// ==========================================
// UI TABS NAVIGATION
// ==========================================
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        const btnTarget = e.target.closest('.tab-btn');
        btnTarget.classList.add('active');
        
        const tabId = btnTarget.dataset.tab;
        document.getElementById(`tab-${tabId}`).classList.add('active');
        
        // Auto load tab-specific grids
        if (tabId === 'brain') {
            loadChessPuzzle();
        } else if (tabId === 'life') {
            renderRadarChart();
        }
    });
});

// ==========================================
// TOAST & PARTICLES (Celebration Logic)
// ==========================================
function showAchievementToast(title, desc) {
    const toast = document.getElementById('achievement-toast');
    document.getElementById('toast-title').textContent = title;
    document.getElementById('toast-desc').textContent = desc;
    
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

function spawnConfetti(x, y) {
    const container = document.getElementById('particle-container');
    const colors = [
        '#fbc6db', // pink
        '#d8b4fe', // lavender
        '#fde047', // gold
        '#93c5fd', // blue
        '#a7f3d0'  // green
    ];
    
    for (let i = 0; i < 24; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Random style setup
        const color = colors[Math.floor(Math.random() * colors.length)];
        particle.style.backgroundColor = color;
        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;
        
        // Setup travel trajectory via custom properties
        const angle = Math.random() * Math.PI * 2;
        const velocity = 40 + Math.random() * 80;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        
        particle.style.setProperty('--tx', `${tx}px`);
        particle.style.setProperty('--ty', `${ty}px`);
        
        container.appendChild(particle);
        
        // Remove after animation completes
        setTimeout(() => {
            particle.remove();
        }, 800);
    }
}

function triggerConfettiStorm() {
    for (let i = 0; i < 5; i++) {
        setTimeout(() => {
            const rx = Math.random() * window.innerWidth;
            const ry = Math.random() * (window.innerHeight / 2);
            spawnConfetti(rx, ry);
        }, i * 200);
    }
}

// ==========================================
// ACHIEVEMENT SYSTEM
// ==========================================
function checkAchievements(questId) {
    if (!state.unlockedAchievements.includes('first_quest')) {
        state.unlockedAchievements.push('first_quest');
        saveState();
        setTimeout(() => {
            showAchievementToast("🏆 Achievement: First Quest!", "You completed your first Life Quest! Aura holds magic.");
        }, 1000);
    }
    
    // Check specific count-based achievements if needed
}

function checkQuestCompletionTrigger(actionType) {
    // This allows in-tab actions to automatically check active quests!
    if (actionType === 'solve_chess') {
        const activeIdx = state.activeQuests.findIndex(q => q.id === 'off_chess' || q.id === 'doom_chess');
        if (activeIdx > -1) {
            completeQuest(state.activeQuests[activeIdx].id);
        }
    } else if (actionType === 'cook_recipe') {
        const activeIdx = state.activeQuests.findIndex(q => q.id === 'off_cook' || q.id === 'night_egg' || q.id === 'day_snack');
        if (activeIdx > -1) {
            completeQuest(state.activeQuests[activeIdx].id);
        }
    }
}

// ==========================================
// PHYSICAL FITNESS DAILY PATH LOGIC
// ==========================================
function getLocalDateString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getFitnessTier(steps) {
    if (steps >= 9) return "Core Master 👑";
    if (steps >= 6) return "Core Strong 🔥";
    if (steps >= 3) return "Core Stabilized ⚡";
    return "Core Novice 🌱";
}

function renderFitnessUI() {
    if (!state.fitness) {
        state.fitness = { steps: 0, lastCompletedDate: null, lastCheckedDate: null };
    }
    
    const steps = state.fitness.steps;
    const progressFill = document.getElementById('fitness-progress-fill');
    const stepLabel = document.getElementById('fitness-step-status');
    const lastCompletedLabel = document.getElementById('fitness-last-date');
    const workoutBtn = document.getElementById('complete-workout-btn');
    
    const fillPercent = Math.min(100, (steps / 10) * 100);
    progressFill.style.width = `${fillPercent}%`;
    
    stepLabel.textContent = `Step ${steps} / 10: ${getFitnessTier(steps)}`;
    lastCompletedLabel.textContent = `Last active: ${state.fitness.lastCompletedDate || 'Never'}`;
    
    const todayStr = getLocalDateString();
    if (state.fitness.lastCompletedDate === todayStr) {
        workoutBtn.disabled = true;
        workoutBtn.innerHTML = `<i class="fa-solid fa-circle-check"></i> Workout Complete for Today!`;
        workoutBtn.style.background = 'rgba(255, 255, 255, 0.05)';
        workoutBtn.style.color = 'var(--text-muted)';
        workoutBtn.style.cursor = 'default';
        workoutBtn.style.transform = 'none';
        workoutBtn.style.boxShadow = 'none';
    } else {
        workoutBtn.disabled = false;
        workoutBtn.innerHTML = `<i class="fa-solid fa-dumbbell"></i> Complete Daily Workout (+1 Step & +20 Vitality XP)`;
        workoutBtn.style.background = '';
        workoutBtn.style.color = '';
        workoutBtn.style.cursor = '';
        workoutBtn.style.transform = '';
        workoutBtn.style.boxShadow = '';
    }
}

function checkFitnessDecay() {
    if (!state.fitness) {
        state.fitness = { steps: 0, lastCompletedDate: null, lastCheckedDate: null };
    }
    
    const todayStr = getLocalDateString();
    const lastCheckDate = state.fitness.lastCheckedDate;
    
    if (lastCheckDate !== todayStr) {
        if (state.fitness.lastCompletedDate) {
            const lastDate = new Date(state.fitness.lastCompletedDate + 'T00:00:00');
            const todayDate = new Date(todayStr + 'T00:00:00');
            const diffTime = todayDate - lastDate;
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays > 1) {
                const stepsToDeduct = diffDays - 1;
                const oldSteps = state.fitness.steps;
                state.fitness.steps = Math.max(0, state.fitness.steps - stepsToDeduct);
                const actualDeducted = oldSteps - state.fitness.steps;
                
                if (actualDeducted > 0) {
                    setTimeout(() => {
                        showAchievementToast(
                            "⚠️ Fitness Step Decay", 
                            `You missed ${stepsToDeduct} day(s) of core training. Rolled back ${actualDeducted} step(s).`
                        );
                    }, 1500);
                }
            }
        }
        state.fitness.lastCheckedDate = todayStr;
        saveState();
    }
}

function completeDailyWorkout(e) {
    if (!state.fitness) {
        state.fitness = { steps: 0, lastCompletedDate: null, lastCheckedDate: null };
    }
    
    const todayStr = getLocalDateString();
    if (state.fitness.lastCompletedDate === todayStr) return;
    
    state.fitness.steps = Math.min(10, state.fitness.steps + 1);
    state.fitness.lastCompletedDate = todayStr;
    saveState();
    
    addXP(20, 'vit');
    
    const rect = e.target.getBoundingClientRect();
    spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
    
    showAchievementToast("💪 Workout Logged!", "Step gained on Vitality Core Path!");
}

// ==========================================
// LIFE UPGRADE HUB DATABASES & LOGIC
// ==========================================

const HOBBY_QUEST_DB = {
    crochet: {
        title: "🧶 Active Crochet Stitch Practice",
        desc: "Spend 10–15 minutes practicing single or double crochet chains, row switches, or counting stitches in your current pattern.",
        difficulty: "Mindful / Offline Focus",
        xp: 15,
        stat: 'int'
    },
    art: {
        title: "🎨 10-Min Sketching / Painting",
        desc: "Grab your sketchpad or canvas. Doodle a quick pencil outline, practice shading with perspective, or wash colors on a grid.",
        difficulty: "Creative / Offline Focus",
        xp: 15,
        stat: 'int'
    },
    henna: {
        title: "🌿 Henna Layout Practice",
        desc: "Draw simple henna patterns (paisleys, dots, humps, or borders) on paper or practice layout configurations on a stencil.",
        difficulty: "Tactile / Offline Focus",
        xp: 15,
        stat: 'int'
    }
};

const MOTIVATION_DECK = [
    {
        title: "Hormone-Safe Core Rule",
        tip: "Avoid high-impact, exhausting jumps when tired. Slow, static core work (Deadbugs, Bird-Dogs) reduces cortisol, helping weight loss & PCOD thyroid balance.",
        author: "Vitality Oracle"
    },
    {
        title: "The 30-Min Screen Detox",
        tip: "Solve 1 Sudoku block or do a Rubik's Cube algorithm run. Doing logical games physically rewires dopamine paths away from scrolling.",
        author: "Logic Oracle"
    },
    {
        title: "The Power of One Row",
        tip: "Can't crochet a whole project today? That's fine! Crocheting just a single row lowers your blood pressure and counts as meditation.",
        author: "Creativity Oracle"
    },
    {
        title: "Learn Henna Step-by-Step",
        tip: "Don't try to draw a full hand. Master the line, then the hump, then the paisley. Consistency builds perfect muscle memory.",
        author: "Artistry Oracle"
    },
    {
        title: "The 1-Concept Rule",
        tip: "Consistency beats intensity. Reading just 1 PowerShell cmdlet details per day is 365 new command formats a year. You will be unstoppable.",
        author: "Tech Oracle"
    },
    {
        title: "No Penalty Growth",
        tip: "Your levels and stats do not decay for missed days. Every small action is a permanent step forward. Respect your body's energy cycle.",
        author: "Mindset Oracle"
    },
    {
        title: "Fuel Over Fasting",
        tip: "Eat a handful of walnuts or pumpkin seeds (rich in zinc and magnesium) to support PCOD hormone health. Never study on an empty tank.",
        author: "Alchemy Oracle"
    }
];

// SVG Radar Chart drawing function
function renderRadarChart() {
    const svg = document.getElementById('radar-chart');
    if (!svg) return;
    svg.innerHTML = '';

    const cx = 150, cy = 150;
    const maxR = 100;
    const pillars = [
        { key: 'intellect', label: 'Intellect' },
        { key: 'vitality', label: 'Vitality' },
        { key: 'alchemy', label: 'Alchemy' },
        { key: 'spirit', label: 'Spirit' },
        { key: 'wealth', label: 'Wealth' },
        { key: 'charisma', label: 'Charisma' }
    ];
    const numPillars = pillars.length;

    // 1. Grid hexagons
    const levels = [2, 4, 6, 8, 10];
    levels.forEach(level => {
        const points = [];
        const r = (level / 10) * maxR;
        for (let i = 0; i < numPillars; i++) {
            const angle = -Math.PI / 2 + (i * Math.PI / 3);
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);
            points.push(`${x},${y}`);
        }
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.setAttribute('points', points.join(' '));
        poly.setAttribute('class', 'radar-grid-line');
        poly.setAttribute('fill', 'none');
        svg.appendChild(poly);
    });

    // 2. Axis lines & labels
    pillars.forEach((p, i) => {
        const angle = -Math.PI / 2 + (i * Math.PI / 3);
        const targetX = cx + maxR * Math.cos(angle);
        const targetY = cy + maxR * Math.sin(angle);
        
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', cx);
        line.setAttribute('y1', cy);
        line.setAttribute('x2', targetX);
        line.setAttribute('y2', targetY);
        line.setAttribute('class', 'radar-axis-line');
        svg.appendChild(line);

        const labelR = maxR + 22;
        const labelX = cx + labelR * Math.cos(angle);
        const labelY = cy + labelR * Math.sin(angle) + (angle === -Math.PI/2 ? -3 : angle === Math.PI/2 ? 8 : 3);
        
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', labelX);
        text.setAttribute('y', labelY);
        text.setAttribute('class', 'radar-axis-label');
        text.textContent = p.label;
        svg.appendChild(text);
    });

    // 3. Target reference
    const targetPoints = [];
    for (let i = 0; i < numPillars; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI / 3);
        const x = cx + maxR * Math.cos(angle);
        const y = cy + maxR * Math.sin(angle);
        targetPoints.push(`${x},${y}`);
    }
    const targetPoly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    targetPoly.setAttribute('points', targetPoints.join(' '));
    targetPoly.setAttribute('class', 'radar-area-target');
    targetPoly.setAttribute('fill', 'none');
    svg.appendChild(targetPoly);

    // 4. Current rating area
    const currentPoints = [];
    const dotsData = [];
    pillars.forEach((p, i) => {
        const angle = -Math.PI / 2 + (i * Math.PI / 3);
        const rating = state.lifeRatings[p.key] || 1;
        const r = (rating / 10) * maxR;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        currentPoints.push(`${x},${y}`);
        dotsData.push({ x, y, pillar: p.key });
    });

    const currentPoly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    currentPoly.setAttribute('points', currentPoints.join(' '));
    currentPoly.setAttribute('class', 'radar-area');
    svg.appendChild(currentPoly);

    // 5. Interaction dots
    dotsData.forEach(d => {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', d.x);
        circle.setAttribute('cy', d.y);
        circle.setAttribute('r', '4.5');
        circle.setAttribute('class', 'radar-dot');
        svg.appendChild(circle);
    });
}

// Render Weekly Hobby card
function renderHobbyQuest() {
    const box = document.getElementById('hobby-quest-box');
    if (!box) return;
    
    const hobbyKey = state.activeHobby || 'crochet';
    const q = HOBBY_QUEST_DB[hobbyKey];
    if (!q) return;

    box.innerHTML = `
        <div class="hobby-quest-header">
            <strong>${q.title}</strong>
            <span class="badge badge-xp">+${q.xp} XP</span>
        </div>
        <p class="desc-text mb-3">${q.desc}</p>
        <div class="flex justify-between align-center">
            <span class="desc-text text-lavender font-semibold" style="font-size:0.75rem;"><i class="fa-solid fa-peace"></i> ${q.difficulty}</span>
            <button class="submit-action-btn btn-secondary" id="complete-hobby-quest-btn"><i class="fa-solid fa-circle-check"></i> Complete Hobby Session</button>
        </div>
    `;
    
    document.getElementById('complete-hobby-quest-btn').addEventListener('click', (e) => {
        addXP(q.xp, q.stat);
        const rect = e.target.getBoundingClientRect();
        spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
        showAchievementToast("🎨 Hobby Quest Checked!", `You logged a creative ${hobbyKey} session! Intellect gained.`);
        renderHobbyQuest();
    });
}

// Render daily core checkboxes status
function renderDailyCoreQuestsUI() {
    const studyCheck = document.getElementById('core-quest-study');
    const yogaCheck = document.getElementById('core-quest-yoga');
    if (!studyCheck || !yogaCheck) return;

    const todayStr = getLocalDateString();
    
    if (state.completedCoreDailies.study === todayStr) {
        studyCheck.checked = true;
        studyCheck.disabled = true;
        studyCheck.parentElement.style.opacity = '0.5';
    } else {
        studyCheck.checked = false;
        studyCheck.disabled = false;
        studyCheck.parentElement.style.opacity = '1';
    }

    if (state.completedCoreDailies.yoga === todayStr) {
        yogaCheck.checked = true;
        yogaCheck.disabled = true;
        yogaCheck.parentElement.style.opacity = '0.5';
    } else {
        yogaCheck.checked = false;
        yogaCheck.disabled = false;
        yogaCheck.parentElement.style.opacity = '1';
    }
}

// Log quick logical mini-games
function logMiniGame(type, e) {
    addXP(15, 'int');
    const rect = e.target.getBoundingClientRect();
    spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
    showAchievementToast("🧩 Logic Gym Logged!", `Completed ${type} solve! Intellect stats updated.`);
}

// Save Focus/Gratitude Journal
function saveLifeJournal(e) {
    const focusVal = document.getElementById('daily-focus-text').value;
    const gratVal = document.getElementById('daily-gratitude-text').value;
    
    state.lifeFocus = focusVal;
    state.lifeGratitude = gratVal;
    
    const todayStr = getLocalDateString();
    let xpAwarded = false;
    
    if (state.lastJournalSaveDate !== todayStr) {
        state.lastJournalSaveDate = todayStr;
        xpAwarded = true;
    }
    
    saveState();
    
    if (xpAwarded) {
        addXP(10, 'spi');
        const rect = e.target.getBoundingClientRect();
        spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
        showAchievementToast("✨ Reflections Anchored", "Gratitude and intentions saved! (+10 Spirit XP)");
    } else {
        synth.playSuccess();
        showAchievementToast("✨ Logs Saved", "Your intentions and reflections have been updated.");
    }
}

// Initialize sliders & journal textareas
function initLifeHubDOM() {
    // 1. Set Sliders
    const keys = ['intellect', 'vitality', 'alchemy', 'spirit', 'wealth', 'charisma'];
    keys.forEach(k => {
        const slider = document.getElementById(`rating-${k}`);
        const textVal = document.getElementById(`rating-val-${k}`);
        if (slider && textVal) {
            const val = state.lifeRatings[k] || 1;
            slider.value = val;
            textVal.textContent = `${val}/10`;
            
            // Slider change event
            slider.addEventListener('input', (e) => {
                const newVal = parseInt(e.target.value);
                state.lifeRatings[k] = newVal;
                textVal.textContent = `${newVal}/10`;
                saveState();
                renderRadarChart();
            });
        }
    });

    // 2. Set Focus/Gratitude
    const focusInp = document.getElementById('daily-focus-text');
    const gratTxt = document.getElementById('daily-gratitude-text');
    if (focusInp && state.lifeFocus) focusInp.value = state.lifeFocus;
    if (gratTxt && state.lifeGratitude) gratTxt.value = state.lifeGratitude;

    // 3. Set Hobby active button
    document.querySelectorAll('[data-hobby]').forEach(btn => {
        if (btn.dataset.hobby === state.activeHobby) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
        
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('[data-hobby]').forEach(b => b.classList.remove('active'));
            const target = e.target.closest('[data-hobby]');
            target.classList.add('active');
            state.activeHobby = target.dataset.hobby;
            saveState();
            renderHobbyQuest();
        });
    });

    // 4. Set Daily Core Checkboxes listeners
    const studyCheck = document.getElementById('core-quest-study');
    const yogaCheck = document.getElementById('core-quest-yoga');
    
    if (studyCheck) {
        studyCheck.addEventListener('change', (e) => {
            if (e.target.checked) {
                const todayStr = getLocalDateString();
                state.completedCoreDailies.study = todayStr;
                saveState();
                addXP(15, 'int');
                renderDailyCoreQuestsUI();
                const rect = e.target.getBoundingClientRect();
                spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
                showAchievementToast("🛡️ Core Study Logged!", "PowerShell/Cloud daily training checked!");
            }
        });
    }

    if (yogaCheck) {
        yogaCheck.addEventListener('change', (e) => {
            if (e.target.checked) {
                const todayStr = getLocalDateString();
                state.completedCoreDailies.yoga = todayStr;
                saveState();
                addXP(15, 'vit');
                renderDailyCoreQuestsUI();
                const rect = e.target.getBoundingClientRect();
                spawnConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
                showAchievementToast("🧘 Yoga & Core Checked!", "PCOD Yoga & Core training completed today!");
            }
        });
    }
}

// Daily Motivation Card draw
function drawMotivationCard(e) {
    const cardEl = document.getElementById('motivation-card');
    const backContent = document.getElementById('card-back-content');
    if (!cardEl || !backContent) return;

    if (!cardEl.classList.contains('flipped')) {
        const card = MOTIVATION_DECK[Math.floor(Math.random() * MOTIVATION_DECK.length)];
        backContent.innerHTML = `
            <div class="card-glow"></div>
            <h4 class="mb-2 text-lavender" style="font-size:0.95rem;">${card.title}</h4>
            <p class="card-back-text" style="font-size:0.8rem;">"${card.tip}"</p>
            <span class="card-back-subtitle" style="font-size:0.65rem; margin-top:0.4rem;">— ${card.author}</span>
        `;
        cardEl.classList.add('flipped');
        
        // Award XP once a day
        const todayStr = getLocalDateString();
        if (state.lastJournalSaveDate !== todayStr) {
            addXP(5, 'spi');
        }
    } else {
        cardEl.classList.remove('flipped');
    }
}

// ==========================================
// APP INITIALIZATION
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    loadState();
    checkFitnessDecay();
    updateUI();
    loadStudyCard();
    initJournal();
    initLifeHubDOM();
    
    const workoutBtn = document.getElementById('complete-workout-btn');
    if (workoutBtn) {
        workoutBtn.addEventListener('click', completeDailyWorkout);
    }

    const logSudokuBtn = document.getElementById('log-sudoku-btn');
    if (logSudokuBtn) {
        logSudokuBtn.addEventListener('click', (e) => logMiniGame("Sudoku", e));
    }

    const logRubiksBtn = document.getElementById('log-rubiks-btn');
    if (logRubiksBtn) {
        logRubiksBtn.addEventListener('click', (e) => logMiniGame("Rubik's Cube", e));
    }

    const saveLifeJournalBtn = document.getElementById('save-life-journal-btn');
    if (saveLifeJournalBtn) {
        saveLifeJournalBtn.addEventListener('click', saveLifeJournal);
    }

    const drawMotivationBtn = document.getElementById('draw-motivation-btn');
    const motivationCard = document.getElementById('motivation-card');
    
    if (drawMotivationBtn) {
        drawMotivationBtn.addEventListener('click', drawMotivationCard);
    }
    if (motivationCard) {
        motivationCard.addEventListener('click', drawMotivationCard);
    }
    
    const resetBtn = document.getElementById('reset-all-progress-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (confirm("Are you sure you want to reset all your stats, levels, and progress? This cannot be undone.")) {
                localStorage.removeItem('aura_hub_state');
                location.reload();
            }
        });
    }
});

