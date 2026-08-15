from typing import Dict, Any, Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
from pathlib import Path
import structlog

logger = structlog.get_logger()


class ReportGenerator:
    """Generates professional PDF reports for forensic cases."""

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.reports_dir = Path("uploads/reports")
        self.reports_dir.mkdir(parents=True, exist_ok=True)

    async def generate_case_report(
        self,
        case_id: str,
        generated_by: str
    ) -> Dict[str, Any]:
        # Gather all data
        case = await self.db.cases.find_one({"_id": ObjectId(case_id)})
        if not case:
            raise ValueError(f"Case {case_id} not found")

        autopsy = await self.db.autopsy_reports.find_one(
            {"case_id": case_id, "status": "completed"}
        )
        evidence_cursor = self.db.evidence.find({"case_id": case_id})
        evidence_list = [e async for e in evidence_cursor]

        risk = await self.db.risk_scores.find_one({"case_id": case_id})
        anomalies_cursor = self.db.anomalies.find({"case_id": case_id})
        anomalies = [a async for a in anomalies_cursor]

        timeline_cursor = self.db.timeline_events.find({"case_id": case_id}).sort("event_time", 1)
        timeline = [t async for t in timeline_cursor]

        file_name = f"report_{case.get('case_number', case_id)}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"
        file_path = str(self.reports_dir / file_name)

        # Try to generate PDF with reportlab
        pdf_generated = await self._generate_pdf(
            file_path, case, autopsy, evidence_list, risk, anomalies, timeline
        )

        file_size = Path(file_path).stat().st_size if Path(file_path).exists() else 0

        report_doc = {
            "case_id": case_id,
            "title": f"Forensic Investigation Report - {case.get('case_number')}",
            "file_name": file_name,
            "file_path": f"reports/{file_name}",
            "file_size": file_size,
            "status": "completed" if pdf_generated else "failed",
            "generated_by": generated_by,
            "sections": ["case_summary", "victim_info", "evidence", "autopsy", "risk", "anomalies", "timeline", "recommendations"],
            "metadata": {
                "case_number": case.get("case_number"),
                "case_title": case.get("title"),
                "evidence_count": len(evidence_list),
                "has_autopsy": autopsy is not None,
                "has_risk_score": risk is not None,
                "anomaly_count": len(anomalies),
                "timeline_event_count": len(timeline)
            },
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }

        result = await self.db.reports.insert_one(report_doc)
        report_doc["id"] = str(result.inserted_id)
        return report_doc

    async def _generate_pdf(
        self,
        file_path: str,
        case: Dict,
        autopsy: Optional[Dict],
        evidence_list: list,
        risk: Optional[Dict],
        anomalies: list,
        timeline: list
    ) -> bool:
        try:
            from reportlab.lib.pagesizes import A4
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.lib.units import cm
            from reportlab.lib.colors import HexColor, black, white
            from reportlab.platypus import (
                SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
            )
            from reportlab.lib.enums import TA_CENTER, TA_LEFT

            doc = SimpleDocTemplate(file_path, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
            styles = getSampleStyleSheet()
            story = []

            # Colors
            primary = HexColor("#1e293b")
            accent = HexColor("#3b82f6")
            danger = HexColor("#ef4444")
            warning = HexColor("#f59e0b")
            success = HexColor("#22c55e")

            title_style = ParagraphStyle("Title", parent=styles["Title"], textColor=white, backColor=primary, fontSize=18, spaceAfter=6, spaceBefore=6, leftIndent=12)
            h2_style = ParagraphStyle("H2", parent=styles["Heading2"], textColor=accent, fontSize=14, spaceAfter=4)
            normal = styles["Normal"]
            normal.fontSize = 10

            # Header
            story.append(Paragraph("ForensicAI Investigation Report", title_style))
            story.append(Spacer(1, 0.5*cm))

            # Case Summary
            story.append(Paragraph("Case Summary", h2_style))
            story.append(HRFlowable(width="100%", thickness=1, color=accent))
            story.append(Spacer(1, 0.3*cm))

            case_data = [
                ["Case Number", case.get("case_number", "N/A")],
                ["Title", case.get("title", "N/A")],
                ["Status", case.get("status", "N/A").upper()],
                ["Priority", case.get("priority", "N/A").upper()],
                ["Created", str(case.get("created_at", "N/A"))[:10]],
            ]
            if risk:
                case_data.append(["Risk Score", f"{risk.get('overall_score', 0):.1f}/100 ({risk.get('risk_level', 'N/A').upper()})"])

            t = Table(case_data, colWidths=[5*cm, 12*cm])
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (0, -1), HexColor("#f1f5f9")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#e2e8f0")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]))
            story.append(t)
            story.append(Spacer(1, 0.5*cm))

            # Victim Info
            vi = case.get("victim_info")
            if vi and any(vi.values()):
                story.append(Paragraph("Victim Information", h2_style))
                story.append(HRFlowable(width="100%", thickness=1, color=accent))
                story.append(Spacer(1, 0.3*cm))

                victim_data = []
                for field, label in [("full_name", "Name"), ("age", "Age"), ("gender", "Gender"), ("nationality", "Nationality")]:
                    if vi.get(field):
                        victim_data.append([label, str(vi[field])])

                if victim_data:
                    vt = Table(victim_data, colWidths=[5*cm, 12*cm])
                    vt.setStyle(TableStyle([
                        ("BACKGROUND", (0, 0), (0, -1), HexColor("#f1f5f9")),
                        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                        ("FONTSIZE", (0, 0), (-1, -1), 10),
                        ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#e2e8f0")),
                        ("PADDING", (0, 0), (-1, -1), 6),
                    ]))
                    story.append(vt)
                story.append(Spacer(1, 0.5*cm))

            # Autopsy Analysis
            if autopsy and autopsy.get("analysis"):
                an = autopsy["analysis"]
                story.append(Paragraph("Autopsy Analysis Findings", h2_style))
                story.append(HRFlowable(width="100%", thickness=1, color=accent))
                story.append(Spacer(1, 0.3*cm))

                autopsy_data = [
                    ["Cause of Death", an.get("cause_of_death", "N/A")],
                    ["Manner of Death", an.get("manner_of_death", "N/A").upper()],
                    ["Confidence", f"{an.get('confidence_score', 0):.0%}"],
                ]
                pmi = an.get("pmi_estimate")
                if pmi:
                    autopsy_data.append(["PMI Estimate", f"{pmi.get('min_hours', 0):.1f}-{pmi.get('max_hours', 0):.1f} hours"])

                at = Table(autopsy_data, colWidths=[5*cm, 12*cm])
                at.setStyle(TableStyle([
                    ("BACKGROUND", (0, 0), (0, -1), HexColor("#f1f5f9")),
                    ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 10),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#e2e8f0")),
                    ("PADDING", (0, 0), (-1, -1), 6),
                ]))
                story.append(at)
                story.append(Spacer(1, 0.3*cm))

                if an.get("summary"):
                    story.append(Paragraph(f"<b>Summary:</b> {an['summary']}", normal))
                story.append(Spacer(1, 0.5*cm))

            # Evidence Summary
            if evidence_list:
                story.append(Paragraph(f"Evidence Summary ({len(evidence_list)} items)", h2_style))
                story.append(HRFlowable(width="100%", thickness=1, color=accent))
                story.append(Spacer(1, 0.3*cm))

                ev_data = [["Title", "Type", "Size", "Status"]]
                for ev in evidence_list[:20]:
                    ev_data.append([
                        ev.get("title", "N/A")[:30],
                        ev.get("evidence_type", "N/A"),
                        f"{ev.get('file_size', 0)//1024}KB",
                        ev.get("status", "N/A")
                    ])

                et = Table(ev_data, colWidths=[7*cm, 3.5*cm, 2.5*cm, 4*cm])
                et.setStyle(TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), primary),
                    ("TEXTCOLOR", (0, 0), (-1, 0), white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#e2e8f0")),
                    ("PADDING", (0, 0), (-1, -1), 5),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, HexColor("#f8fafc")]),
                ]))
                story.append(et)
                story.append(Spacer(1, 0.5*cm))

            # Risk Score
            if risk:
                story.append(Paragraph("Risk Assessment", h2_style))
                story.append(HRFlowable(width="100%", thickness=1, color=accent))
                story.append(Spacer(1, 0.3*cm))
                story.append(Paragraph(f"<b>Overall Risk Score:</b> {risk.get('overall_score', 0):.1f}/100 - {risk.get('risk_level', 'N/A').upper()}", normal))
                story.append(Spacer(1, 0.2*cm))
                for factor in risk.get("factors", [])[:5]:
                    story.append(Paragraph(f"• <b>{factor.get('factor')}:</b> {factor.get('explanation', '')}", normal))
                story.append(Spacer(1, 0.5*cm))

            # Anomalies
            if anomalies:
                story.append(Paragraph(f"Detected Anomalies ({len(anomalies)})", h2_style))
                story.append(HRFlowable(width="100%", thickness=1, color=accent))
                story.append(Spacer(1, 0.3*cm))
                for an in anomalies[:10]:
                    story.append(Paragraph(f"• <b>[{an.get('severity', '').upper()}]</b> {an.get('title')}: {an.get('description')}", normal))
                story.append(Spacer(1, 0.5*cm))

            # Disclaimer
            disclaimer_style = ParagraphStyle("Disclaimer", parent=styles["Normal"], textColor=HexColor("#64748b"), fontSize=8, borderColor=HexColor("#e2e8f0"), borderWidth=1, borderPadding=8)
            story.append(HRFlowable(width="100%", thickness=1, color=HexColor("#e2e8f0")))
            story.append(Spacer(1, 0.3*cm))
            story.append(Paragraph(
                "DISCLAIMER: This report was generated by ForensicAI, an AI-powered investigation support system. "
                "All AI-generated findings are preliminary and for investigative support purposes only. "
                "All conclusions must be verified by licensed forensic experts before any official determination.",
                disclaimer_style
            ))

            doc.build(story)
            return True

        except Exception as e:
            logger.error("PDF generation failed", error=str(e))
            return False
