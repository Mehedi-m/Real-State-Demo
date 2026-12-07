(function () {
  const marker = "estateERP_projectDemoSeeded";
  if (localStorage.getItem(marker)) return;

  const projectsKey = "estateERP_projects";
  const currentProjects = read(projectsKey);
  if (currentProjects.length) {
    localStorage.setItem(marker, "1");
    return;
  }

  const today = new Date();
  const date = offset => {
    const value = new Date(today);
    value.setDate(value.getDate() + offset);
    return value.toISOString().slice(0, 10);
  };
  const stamp = offset => new Date(today.getTime() + offset * 86400000).toISOString();
  const projectId = "PRJ-2026-001";
  const secondProjectId = "PRJ-2026-002";
  const engineerId = "TEAM-ENG-001";
  const managerId = "TEAM-PM-001";
  const teamContractorId = "TEAM-CON-001";
  const contractorId = "CON-001";
  const pilingId = "MS-2026-001";
  const structureId = "MS-2026-002";
  const mepId = "MS-2026-003";
  const firstWorkOrderId = "WO-2026-001";
  const secondWorkOrderId = "WO-2026-002";

  const seed = {
    "estateERP_projects": [
      {
        id: projectId, name: "Green Valley Residency", projectName: "Green Valley Residency",
        code: "GVR-001", projectCode: "GVR-001", projectType: "Residential", status: "Active",
        location: "Uttara, Dhaka", landSize: 8.5, landUnit: "Katha",
        landOwnership: "Joint Venture", landReference: "JV-RAJ-2025-014",
        startDate: date(-150), endDate: date(420), actualStartDate: date(-132),
        approvalAuthority: "RAJUK", approvalStatus: "Approved",
        approvalNotes: "Demo approval record. Reference RAJUK/GVR/2025/118.",
        towers: [{ id: "TWR-A", name: "Tower A", code: "A" }, { id: "TWR-B", name: "Tower B", code: "B" }],
        phases: [
          { id: "PH-01", name: "Foundation", status: "Completed" },
          { id: "PH-02", name: "Structure", status: "In Progress" },
          { id: "PH-03", name: "Finishing", status: "Not Started" }
        ],
        budgetHeads: [{ id: "BH-CIV", name: "Civil Works", code: "CIV" }, { id: "BH-MEP", name: "MEP", code: "MEP" }],
        description: "Residential development with two towers and shared amenities.",
        notes: "Sample project data for the connected Phase 6 workflow.",
        createdAt: stamp(-150), updatedAt: stamp(-1)
      },
      {
        id: secondProjectId, name: "Riverside Commercial Plaza", projectName: "Riverside Commercial Plaza",
        code: "RCP-002", projectCode: "RCP-002", projectType: "Commercial", status: "Planning",
        location: "Keraniganj, Dhaka", landSize: 5.2, landUnit: "Katha",
        landOwnership: "Company Owned", landReference: "DEED-KRJ-2025-022",
        startDate: date(30), endDate: date(540), approvalAuthority: "RAJUK",
        approvalStatus: "Under Review", towers: [{ id: "BLK-A", name: "Block A", code: "A" }],
        phases: [{ id: "PH-R1", name: "Land & Design", status: "In Progress" }],
        budgetHeads: [{ id: "BH-R1", name: "Pre-construction", code: "PRE" }],
        description: "Commercial plaza in planning and authority review.",
        notes: "Sample project data.", createdAt: stamp(-35), updatedAt: stamp(-2)
      }
    ],
    "estateERP_milestones": [
      {
        id: pilingId, projectId, projectName: "Green Valley Residency", projectCode: "GVR-001",
        name: "Piling", sequence: 1, tower: "Tower A", floor: "Foundation",
        plannedStart: date(-145), plannedEnd: date(-75), actualStart: date(-140), actualEnd: date(-80),
        weight: 20, progress: 100, engineer: "Rafiq Ahmed", contractor: "Delta Construction",
        dependency: "", evidence: "GVR-A-PILING-CERT-01", notes: "Sample completed milestone.",
        status: "Completed",
        approvals: {
          engineer: { approved: true, by: "Rafiq Ahmed", at: stamp(-78) },
          pm: { approved: true, by: "Samira Rahman", at: stamp(-77) },
          management: { approved: true, by: "Management Demo", at: stamp(-76) }
        },
        createdAt: stamp(-150), updatedAt: stamp(-76)
      },
      {
        id: structureId, projectId, projectName: "Green Valley Residency", projectCode: "GVR-001",
        name: "Structure", sequence: 2, tower: "Tower A", floor: "Level 5",
        plannedStart: date(-70), plannedEnd: date(95), actualStart: date(-68), actualEnd: "",
        weight: 50, progress: 65, engineer: "Rafiq Ahmed", contractor: "Delta Construction",
        dependency: pilingId, evidence: "", notes: "Casting and inspection sequence.",
        status: "In Progress", approvals: { engineer: null, pm: null, management: null },
        createdAt: stamp(-70), updatedAt: stamp(-1)
      },
      {
        id: mepId, projectId, projectName: "Green Valley Residency", projectCode: "GVR-001",
        name: "MEP First Fix", sequence: 3, tower: "Tower A", floor: "Level 3",
        plannedStart: date(45), plannedEnd: date(145), actualStart: "", actualEnd: "",
        weight: 30, progress: 0, engineer: "Nusrat Jahan", contractor: "Delta Construction",
        dependency: structureId, evidence: "", notes: "Starts after the structure work is released.",
        status: "Planned", approvals: { engineer: null, pm: null, management: null },
        createdAt: stamp(-5), updatedAt: stamp(-5)
      },
      {
        id: "MS-2026-004", projectId, projectName: "Green Valley Residency", projectCode: "GVR-001",
        name: "Land Handover Review", sequence: 4, tower: "", floor: "",
        plannedStart: date(-10), plannedEnd: date(2), actualStart: date(-8), actualEnd: "",
        weight: 0, progress: 100, engineer: "Rafiq Ahmed", contractor: "",
        dependency: "", evidence: "GVR-LAND-HANDOVER-REF-01",
        notes: "Sample approval gate demonstrating the Engineer → PM → Management sequence.",
        status: "Ready for Approval", approvals: { engineer: null, pm: null, management: null },
        createdAt: stamp(-10), updatedAt: stamp(-1)
      }
    ],
    "estateERP_projectTeam": [
      { id: engineerId, name: "Rafiq Ahmed", role: "Engineer", company: "Estate ERP", phone: "01711-555-101", email: "rafiq@example.demo", specialization: "Civil", projectId, projectName: "Green Valley Residency", status: "Active", notes: "Site engineer", createdAt: stamp(-100) },
      { id: managerId, name: "Samira Rahman", role: "Project Manager", company: "Estate ERP", phone: "01711-555-102", email: "samira@example.demo", specialization: "Project Delivery", projectId, projectName: "Green Valley Residency", status: "Active", notes: "Project manager", createdAt: stamp(-100) },
      { id: teamContractorId, name: "Delta Construction", role: "Contractor", company: "Delta Construction", phone: "01711-555-103", email: "site@delta.example.demo", specialization: "Structural Work", projectId, projectName: "Green Valley Residency", status: "Active", notes: "Main structural contractor", createdAt: stamp(-85) },
      { id: "TEAM-ENG-002", name: "Nusrat Jahan", role: "Engineer", company: "Estate ERP", phone: "01711-555-104", email: "nusrat@example.demo", specialization: "MEP", projectId, projectName: "Green Valley Residency", status: "Active", notes: "MEP engineer", createdAt: stamp(-60) }
    ],
    "estateERP_workOrders": [
      {
        id: firstWorkOrderId, reference: "WO-2026-001", title: "Cast Tower A Level 5 slab",
        workType: "Construction", projectId, projectName: "Green Valley Residency", projectCode: "GVR-001",
        milestoneId: structureId, milestoneName: "Structure", tower: "Tower A", floor: "Level 5",
        priority: "High", engineerId, engineerName: "Rafiq Ahmed",
        contractorId: teamContractorId, contractorName: "Delta Construction",
        startDate: date(-12), dueDate: date(8), dependencyId: "", description: "Complete formwork, reinforcement inspection and slab casting for Level 5.",
        resources: "OPC cement, reinforcement steel, concrete pump", remarks: "Submit inspection evidence before pour.",
        progress: 65, status: "In Progress", createdAt: stamp(-12), updatedAt: stamp(-1)
      },
      {
        id: secondWorkOrderId, reference: "WO-2026-002", title: "Inspect Tower A Level 4 reinforcement",
        workType: "Inspection", projectId, projectName: "Green Valley Residency", projectCode: "GVR-001",
        milestoneId: structureId, milestoneName: "Structure", tower: "Tower A", floor: "Level 4",
        priority: "Medium", engineerId, engineerName: "Rafiq Ahmed",
        contractorId: teamContractorId, contractorName: "Delta Construction",
        startDate: date(-20), dueDate: date(-12), dependencyId: "", description: "Complete reinforcement inspection and submit the signed checklist.",
        resources: "Inspection checklist and approved drawings", remarks: "Demo submitted work order.",
        progress: 100, status: "Submitted", createdAt: stamp(-20), updatedAt: stamp(-12)
      },
      {
        id: "WO-2026-003", reference: "WO-2026-003", title: "Coordinate MEP sleeve layout",
        workType: "Mechanical", projectId, projectName: "Green Valley Residency", projectCode: "GVR-001",
        milestoneId: mepId, milestoneName: "MEP First Fix", tower: "Tower A", floor: "Level 3",
        priority: "Medium", engineerId: "TEAM-ENG-002", engineerName: "Nusrat Jahan",
        contractorId: "", contractorName: "", startDate: date(45), dueDate: date(68),
        dependencyId: firstWorkOrderId, description: "Coordinate MEP sleeve locations with the structural team.",
        resources: "MEP coordination drawings", remarks: "",
        progress: 0, status: "Assigned", createdAt: stamp(-3), updatedAt: stamp(-3)
      }
    ],
    "estateERP_contractors": [
      {
        id: contractorId, name: "Delta Construction", companyName: "Delta Construction",
        code: "CON-001", businessType: "Private Limited", specialization: "Structural Work",
        contactPerson: "Imran Hossain", designation: "Site Lead", phone: "01711-555-103",
        email: "site@delta.example.demo", tradeLicense: "DEMO-TL-001", vatBin: "DEMO-BIN-001",
        tin: "DEMO-TIN-001", rating: 4.4, status: "Active", address: "Uttara, Dhaka",
        notes: "Sample contractor shared by the work-order and billing demos.",
        createdAt: stamp(-85), updatedAt: stamp(-2)
      }
    ],
    "estateERP_contractorContracts": [
      {
        id: "CTR-2026-001", reference: "CTR-2026-001", title: "Tower A Structural Works",
        contractorId, contractorName: "Delta Construction", projectId, projectName: "Green Valley Residency",
        type: "Work Package", value: 18500000, startDate: date(-80), endDate: date(130),
        paymentTerms: "Monthly measurement and approval", status: "Active",
        documentRef: "DOC-CONTRACT-GVR-001", terms: "Structural work package; sample contract only.",
        createdAt: stamp(-80), updatedAt: stamp(-2)
      }
    ],
    "estateERP_measurementBills": [
      {
        id: "MB-2026-001", reference: "MB-2026-001", billDate: date(-3),
        contractorId, contractorName: "Delta Construction", contractId: "CTR-2026-001",
        contractReference: "CTR-2026-001", workOrderId: firstWorkOrderId,
        workOrderReference: "WO-2026-001", projectId, projectName: "Green Valley Residency",
        description: "Tower A Level 5 formwork and reinforcement progress",
        unit: "LS", quantity: 1, rate: 425000, amount: 425000,
        billPeriod: "Current period", notes: "Sample measurement bill.",
        documentRef: "DOC-MEASURE-GVR-001", status: "Submitted",
        createdAt: stamp(-3), updatedAt: stamp(-2),
        history: [{ status: "Submitted", date: stamp(-2), by: "Demo User", remarks: "Submitted for review" }]
      }
    ],
    "estateERP_dailySiteUpdates": [
      {
        id: "DSU-2026-001", reference: "DSU-2026-001", reportDate: date(0),
        projectId, projectName: "Green Valley Residency", tower: "Tower A",
        milestoneId: structureId, milestoneName: "Structure", workOrderId: firstWorkOrderId,
        workOrderReference: "WO-2026-001", supervisor: "Rafiq Ahmed",
        weather: "Sunny", siteCondition: "Slab formwork and reinforcement work progressed as planned.",
        labour: { Engineers: 2, Supervisors: 2, Masons: 8, Helpers: 16, Electricians: 2, Plumbers: 1, Carpenters: 8, "Other Workers": 3 },
        labourTotal: 42, materialsUsed: [{ name: "OPC Cement", quantity: 48, unit: "Bag" }],
        issues: [{ id: "SITE-ISS-001", description: "Concrete pump delivery shifted by one day.", severity: "Medium", owner: "Imran Hossain", status: "In Progress", dueDate: date(2), actionRequired: "Confirm the revised delivery slot.", createdAt: stamp(-1) }],
        issueDescription: "Concrete pump delivery shifted by one day.",
        issueSeverity: "Medium", issueOwner: "Imran Hossain", issueStatus: "In Progress",
        issueDueDate: date(2), actionRequired: "Confirm the revised delivery slot.", workProgress: 65,
        photos: [], remarks: "Sample daily update; see linked issue record.", createdAt: stamp(-1), updatedAt: stamp(-1)
      }
    ],
    "estateERP_issuesRisks": [
      {
        id: "IR-2026-001", reference: "IR-2026-001", type: "Issue",
        title: "Concrete pump delivery delay", category: "Delay",
        identifiedDate: date(-1), projectId, projectName: "Green Valley Residency",
        tower: "Tower A", milestoneId: structureId, milestoneName: "Structure",
        workOrderId: firstWorkOrderId, workOrderReference: "WO-2026-001",
        contractorId, contractorName: "Delta Construction",
        description: "Delivery rescheduling may affect the planned Level 5 slab pour.",
        probability: 3, impact: 3, riskScore: 9, severity: "Medium",
        riskResponse: "Mitigate", escalated: false,
        mitigation: "Confirm revised delivery and maintain an alternate supplier.",
        actionOwner: "Imran Hossain", ownerDepartment: "Site Contractor",
        dueDate: date(2), status: "In Progress",
        correctiveAction: "Alternate supplier availability is being checked.",
        resolutionNotes: "", escalatedTo: "", source: "Daily Site Update",
        sourceRecordId: "DSU-2026-001",
        remarks: "Linked to DSU-2026-001.", history: [],
        createdAt: stamp(-1), updatedAt: stamp(-1)
      }
    ],
    "estateERP_boqItems": [
      {
        id: "BOQ-2026-001", reference: "BOQ-0001", itemId: "INV-CEM-001",
        itemCode: "CEM-001", itemName: "OPC Cement (50 kg)", projectId,
        projectName: "Green Valley Residency", tower: "Tower A", phase: "Structure",
        category: "Cement", unit: "Bag", boqQty: 220, rate: 560,
        allowedWastagePct: 3, wastageQty: 2, notes: "Standard structural grade.",
        createdAt: stamp(-70), updatedAt: stamp(-1)
      },
      {
        id: "BOQ-2026-002", reference: "BOQ-0002", itemId: "INV-STEEL-001",
        itemCode: "STL-001", itemName: "Reinforcement Steel", projectId,
        projectName: "Green Valley Residency", tower: "Tower A", phase: "Structure",
        category: "Steel", unit: "Kg", boqQty: 1800, rate: 98,
        allowedWastagePct: 2, wastageQty: 12, notes: "Grade 60 reinforcement.",
        createdAt: stamp(-70), updatedAt: stamp(-1)
      }
    ],
    "estateERP_inventoryItems": [
      { id: "INV-CEM-001", itemCode: "CEM-001", code: "CEM-001", itemName: "OPC Cement (50 kg)", name: "OPC Cement (50 kg)", category: "Cement", unit: "Bag", uom: "Bag", currentStock: 420, reorderLevel: 100, status: "Active" },
      { id: "INV-STEEL-001", itemCode: "STL-001", code: "STL-001", itemName: "Reinforcement Steel", name: "Reinforcement Steel", category: "Steel", unit: "Kg", uom: "Kg", currentStock: 3800, reorderLevel: 600, status: "Active" }
    ],
    "estateERP_materialIssues": [
      {
        id: "MIN-2026-001", reference: "MIN-2026-001", status: "Approved",
        projectId, projectName: "Green Valley Residency", tower: "Tower A",
        issueDate: date(-2), requestedBy: "Rafiq Ahmed", approvedBy: "Samira Rahman",
        items: [
          { itemId: "INV-CEM-001", itemCode: "CEM-001", itemName: "OPC Cement (50 kg)", issuedQty: 145, unit: "Bag" },
          { itemId: "INV-STEEL-001", itemCode: "STL-001", itemName: "Reinforcement Steel", issuedQty: 1160, unit: "Kg" }
        ],
        notes: "Approved demo issue linked to the project BOQ."
      }
    ]
  };

  Object.keys(seed).forEach(key => {
    const existing = read(key);
    if (!existing.length) localStorage.setItem(key, JSON.stringify(seed[key]));
  });
  localStorage.setItem(marker, "1");

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }
})();
