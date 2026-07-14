using iText.Commons.Actions;
using iText.IO.Font.Constants;
using iText.Kernel.Colors;
using iText.Kernel.Pdf.Event;
using iText.Kernel.Font;
using iText.Kernel.Geom;
using iText.Kernel.Pdf;
using iText.Kernel.Pdf.Canvas;
using iText.Kernel.Pdf.Canvas.Draw;
using iText.Layout;
using iText.Layout.Borders;
using iText.Layout.Element;
using iText.Layout.Properties;
using LexCore.API.Models;
using NUnit.Framework.Internal.Execution;

namespace LexCore.API.Services;

public class PdfService
{
    // ── Brand colors ─────────────────────────────────────
    private static readonly DeviceRgb ColorGold = new(180, 140, 40);
    private static readonly DeviceRgb ColorDarkNavy = new(15, 30, 60);
    private static readonly DeviceRgb ColorMidGray = new(100, 100, 110);
    private static readonly DeviceRgb ColorLightGray = new(240, 240, 243);
    private static readonly DeviceRgb ColorBorder = new(210, 210, 215);

    // ── Accent bar event handler ──────────────────────────
    private class AccentBarHandler : AbstractPdfDocumentEventHandler
    {
        protected override void OnAcceptedEvent(AbstractPdfDocumentEvent @event)
        {
            if (@event is not PdfDocumentEvent docEvent) return;

            var page = docEvent.GetPage();
            var pageSize = page.GetPageSize();
            var canvas = new PdfCanvas(page);

            canvas.SetFillColor(ColorGold)
                  .Rectangle(0, pageSize.GetHeight() - 7, pageSize.GetWidth(), 7)
                  .Fill();

            canvas.SetFillColor(ColorDarkNavy)
                  .Rectangle(0, pageSize.GetHeight() - 10, pageSize.GetWidth(), 3)
                  .Fill();

            canvas.Release();
        }
    }

    public byte[] GenerateContractPdf(Contract contract, string firmName)
    {
        using var stream = new MemoryStream();
        var writer = new PdfWriter(stream);
        var pdf = new PdfDocument(writer);

        // Register accent bar on every page
        pdf.AddEventHandler(PdfDocumentEvent.START_PAGE, new AccentBarHandler());

        var document = new Document(pdf, PageSize.A4);
        document.SetMargins(72, 56, 72, 56);

        // ── Fonts ─────────────────────────────────────────
        var fontBold = PdfFontFactory.CreateFont(StandardFonts.TIMES_BOLD);
        var fontItalic = PdfFontFactory.CreateFont(StandardFonts.TIMES_ITALIC);
        var fontRegular = PdfFontFactory.CreateFont(StandardFonts.TIMES_ROMAN);
        var fontMono = PdfFontFactory.CreateFont(StandardFonts.HELVETICA);
        var fontMonoB = PdfFontFactory.CreateFont(StandardFonts.HELVETICA_BOLD);

        // ── Firm name / letterhead ────────────────────────
        document.Add(new Paragraph(firmName.ToUpper())
            .SetFont(fontBold)
            .SetFontSize(17)
            .SetFontColor(ColorDarkNavy)
            .SetTextAlignment(TextAlignment.CENTER)
            .SetCharacterSpacing(2f)
            .SetMarginTop(18)
            .SetMarginBottom(2));

        document.Add(new Paragraph("LEGAL SERVICES")
            .SetFont(fontMono)
            .SetFontSize(8)
            .SetFontColor(ColorMidGray)
            .SetTextAlignment(TextAlignment.CENTER)
            .SetCharacterSpacing(3f)
            .SetMarginBottom(16));

        // ── Gold rule under letterhead ────────────────────
        document.Add(GoldRule());
        document.Add(Spacer(6));

        // ── Document title ────────────────────────────────
        var contractTypeLabel = contract.ContractType?.ToUpperInvariant() ?? "CONTRACT";
        document.Add(new Paragraph($"{contractTypeLabel} AGREEMENT")
            .SetFont(fontBold)
            .SetFontSize(13)
            .SetFontColor(ColorDarkNavy)
            .SetTextAlignment(TextAlignment.CENTER)
            .SetMarginBottom(4));

        document.Add(new Paragraph(contract.Title)
            .SetFont(fontItalic)
            .SetFontSize(10)
            .SetFontColor(ColorMidGray)
            .SetTextAlignment(TextAlignment.CENTER)
            .SetMarginBottom(14));

        // ── Metadata table ────────────────────────────────
        document.Add(BuildMetadataTable(contract, fontMonoB, fontMono));
        document.Add(Spacer(18));

        // ── Parties section ───────────────────────────────
        document.Add(SectionHeading("PARTIES TO THIS AGREEMENT", fontMonoB));
        document.Add(BuildPartiesTable(contract, fontBold, fontRegular, fontItalic));
        document.Add(Spacer(18));

        // ── Contract content ──────────────────────────────
        document.Add(SectionHeading("CONTRACT TERMS AND CONDITIONS", fontMonoB));
        document.Add(Spacer(4));

        if (!string.IsNullOrWhiteSpace(contract.Content))
        {
            var paragraphs = contract.Content
                .Split(new[] { "\r\n\r\n", "\n\n" }, StringSplitOptions.RemoveEmptyEntries);

            foreach (var para in paragraphs)
            {
                document.Add(new Paragraph(para.Trim())
                    .SetFont(fontRegular)
                    .SetFontSize(10.5f)
                    .SetFontColor(ColorDarkNavy)
                    .SetTextAlignment(TextAlignment.JUSTIFIED)
                    .SetFirstLineIndent(24)
                    .SetMultipliedLeading(1.5f)
                    .SetMarginBottom(8));
            }
        }
        else
        {
            document.Add(new Paragraph("No contract content has been provided for this agreement.")
                .SetFont(fontItalic)
                .SetFontSize(10)
                .SetFontColor(ColorMidGray)
                .SetMarginBottom(8));
        }

        document.Add(Spacer(24));

        // ── Signature block ───────────────────────────────
        document.Add(GoldRule());
        document.Add(Spacer(10));

        document.Add(new Paragraph("IN WITNESS WHEREOF")
            .SetFont(fontMonoB)
            .SetFontSize(8)
            .SetFontColor(ColorMidGray)
            .SetCharacterSpacing(2f)
            .SetTextAlignment(TextAlignment.CENTER)
            .SetMarginBottom(4));

        document.Add(new Paragraph(
            "The parties hereto have executed this Agreement as of the date first written above.")
            .SetFont(fontItalic)
            .SetFontSize(9.5f)
            .SetFontColor(ColorMidGray)
            .SetTextAlignment(TextAlignment.CENTER)
            .SetMarginBottom(20));

        document.Add(BuildSignatureTable(contract, fontBold, fontRegular, fontItalic));
        document.Add(Spacer(30));

        // ── Footer ────────────────────────────────────────
        document.Add(ThinRule());
        document.Add(Spacer(6));
        document.Add(new Paragraph(
            $"This document was generated by LexCore on {DateTime.UtcNow:MMMM dd, yyyy} at {DateTime.UtcNow:HH:mm} UTC ")
            .SetFont(fontMono)
            .SetFontSize(7.5f)
            .SetFontColor(ColorMidGray)
            .SetTextAlignment(TextAlignment.CENTER));

        document.Close();
        return stream.ToArray();
    }

    // ── Metadata box ──────────────────────────────────────
    private static Table BuildMetadataTable(Contract contract,
        PdfFont labelFont, PdfFont valueFont)
    {
        var table = new Table(UnitValue.CreatePercentArray(new float[] { 1, 1, 1, 1 }))
            .SetWidth(UnitValue.CreatePercentValue(100))
            .SetBackgroundColor(ColorLightGray)
            .SetBorderRadius(new BorderRadius(4));

        void AddMeta(string label, string? value)
        {
            var cell = new Cell()
                .SetBorder(Border.NO_BORDER)
                .SetPadding(10)
                .Add(new Paragraph(label)
                    .SetFont(labelFont)
                    .SetFontSize(7)
                    .SetFontColor(ColorMidGray)
                    .SetCharacterSpacing(1f)
                    .SetMarginBottom(3))
                .Add(new Paragraph(value ?? "—")
                    .SetFont(valueFont)
                    .SetFontSize(9.5f)
                    .SetFontColor(ColorDarkNavy));
            table.AddCell(cell);
        }

        AddMeta("CONTRACT TYPE", contract.ContractType);
        AddMeta("STATUS", contract.Status);
        AddMeta("EFFECTIVE DATE", contract.StartDate?.ToString("MMM dd, yyyy"));
        AddMeta("EXPIRY DATE", contract.ExpiryDate?.ToString("MMM dd, yyyy"));

        return table;
    }

    // ── Parties table ─────────────────────────────────────
    private static Table BuildPartiesTable(Contract contract,
        PdfFont boldFont, PdfFont regularFont, PdfFont italicFont)
    {
        var table = new Table(UnitValue.CreatePercentArray(new float[] { 1, 1 }))
            .SetWidth(UnitValue.CreatePercentValue(100));

        Cell PartyCell(string role, string name, string? email)
        {
            return new Cell()
                .SetBorder(Border.NO_BORDER)
                .SetBorderLeft(new SolidBorder(ColorGold, 2.5f))
                .SetPaddingLeft(12)
                .SetPaddingRight(16)
                .SetPaddingTop(8)
                .SetPaddingBottom(8)
                .Add(new Paragraph(role)
                    .SetFont(boldFont)
                    .SetFontSize(7.5f)
                    .SetFontColor(ColorMidGray)
                    .SetCharacterSpacing(1f)
                    .SetMarginBottom(3))
                .Add(new Paragraph(name)
                    .SetFont(boldFont)
                    .SetFontSize(11)
                    .SetFontColor(ColorDarkNavy)
                    .SetMarginBottom(2))
                .Add(new Paragraph(email ?? " ")
                    .SetFont(italicFont)
                    .SetFontSize(9)
                    .SetFontColor(ColorMidGray));
        }

        table.AddCell(PartyCell("FIRST PARTY", contract.PartyOneName, contract.PartyOneEmail));
        table.AddCell(PartyCell("SECOND PARTY", contract.PartyTwoName, contract.PartyTwoEmail));

        return table;
    }

    // ── Signature table ───────────────────────────────────
    private static Table BuildSignatureTable(Contract contract,
        PdfFont boldFont, PdfFont regularFont, PdfFont italicFont)
    {
        var table = new Table(UnitValue.CreatePercentArray(new float[] { 1, 1 }))
            .SetWidth(UnitValue.CreatePercentValue(100));

        Cell SigCell(string name, string? email)
        {
            return new Cell()
                .SetBorder(Border.NO_BORDER)
                .SetPaddingRight(24)
                .SetPaddingLeft(8)
                .Add(new Paragraph(name)
                    .SetFont(boldFont)
                    .SetFontSize(10)
                    .SetFontColor(ColorDarkNavy)
                    .SetMarginBottom(2))
                .Add(new Paragraph(email ?? " ")
                    .SetFont(italicFont)
                    .SetFontSize(8.5f)
                    .SetFontColor(ColorMidGray)
                    .SetMarginBottom(32))
                .Add(new Paragraph("_________________________________")
                    .SetFont(regularFont)
                    .SetFontSize(10)
                    .SetFontColor(ColorBorder)
                    .SetMarginBottom(4))
                .Add(new Paragraph("Authorized Signature")
                    .SetFont(regularFont)
                    .SetFontSize(8)
                    .SetFontColor(ColorMidGray)
                    .SetMarginBottom(2))
                .Add(new Paragraph("Date: ___________________________")
                    .SetFont(regularFont)
                    .SetFontSize(8.5f)
                    .SetFontColor(ColorMidGray));
        }

        table.AddCell(SigCell(contract.PartyOneName, contract.PartyOneEmail));
        table.AddCell(SigCell(contract.PartyTwoName, contract.PartyTwoEmail));

        return table;
    }

    // ── Helpers ───────────────────────────────────────────
    private static Paragraph SectionHeading(string text, PdfFont font) =>
        new Paragraph(text)
            .SetFont(font)
            .SetFontSize(8)
            .SetFontColor(ColorGold)
            .SetCharacterSpacing(2.5f)
            .SetMarginBottom(8);

    private static LineSeparator GoldRule()
    {
        var line = new SolidLine(1.2f);
        line.SetColor(ColorGold);
        return new LineSeparator(line);
    }

    private static LineSeparator ThinRule()
    {
        var line = new SolidLine(0.5f);
        line.SetColor(ColorBorder);
        return new LineSeparator(line);
    }

    private static Paragraph Spacer(float height) =>
        new Paragraph("").SetMarginBottom(height);
}