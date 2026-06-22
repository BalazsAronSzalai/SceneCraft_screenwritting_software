use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

// ---------------------------------------------------------
// 1. JSON Structures (Matches Svelte / TipTap representation)
// ---------------------------------------------------------

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct OutlineCard {
    pub id: String,
    #[serde(rename = "sceneId")]
    pub scene_id: String,
    pub title: String,
    pub summary: String,
    pub color: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct ScriptParagraph {
    pub id: String,
    #[serde(rename = "type")]
    pub element_type: String, // SceneHeading, Action, Character, Dialogue, Parenthetical, Transition, Shot
    pub text: String,
    #[serde(rename = "dualId", skip_serializing_if = "Option::is_none")]
    pub dual_id: Option<String>,
    #[serde(rename = "revisionColor", skip_serializing_if = "Option::is_none")]
    pub revision_color: Option<String>,
    #[serde(rename = "hasRevisionMark", default)]
    pub has_revision_mark: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct ScriptMetadata {
    pub title: String,
    pub author: String,
    #[serde(rename = "draftColor")]
    pub draft_color: String,
    pub locked: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct ScriptDocument {
    pub outline: Vec<OutlineCard>,
    pub content: Vec<ScriptParagraph>,
    pub metadata: ScriptMetadata,
}

// ---------------------------------------------------------
// 2. XML Structures (Structured, human-readable tags)
// ---------------------------------------------------------

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
#[serde(rename = "SceneCraft")]
pub struct XmlScriptDocument {
    #[serde(rename = "@productName")]
    pub product_name: String,
    #[serde(rename = "@version")]
    pub version: String,
    #[serde(rename = "Metadata")]
    pub metadata: XmlScriptMetadata,
    #[serde(rename = "Outline")]
    pub outline: XmlOutlineWrapper,
    #[serde(rename = "Content")]
    pub content: XmlContentWrapper,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct XmlScriptMetadata {
    #[serde(rename = "Title")]
    pub title: String,
    #[serde(rename = "Author")]
    pub author: String,
    #[serde(rename = "DraftColor")]
    pub draft_color: String,
    #[serde(rename = "Locked")]
    pub locked: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone, Default, PartialEq)]
pub struct XmlOutlineWrapper {
    #[serde(rename = "OutlineCard", default)]
    pub cards: Vec<XmlOutlineCard>,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct XmlOutlineCard {
    #[serde(rename = "@id")]
    pub id: String,
    #[serde(rename = "@sceneId")]
    pub scene_id: String,
    #[serde(rename = "@color")]
    pub color: String,
    #[serde(rename = "Title")]
    pub title: String,
    #[serde(rename = "Summary")]
    pub summary: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, Default, PartialEq)]
pub struct XmlContentWrapper {
    #[serde(rename = "Paragraph", default)]
    pub paragraphs: Vec<XmlScriptParagraph>,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
pub struct XmlScriptParagraph {
    #[serde(rename = "@id")]
    pub id: String,
    #[serde(rename = "@type")]
    pub element_type: String,
    #[serde(rename = "@dualId", skip_serializing_if = "Option::is_none")]
    pub dual_id: Option<String>,
    #[serde(rename = "@revisionColor", skip_serializing_if = "Option::is_none")]
    pub revision_color: Option<String>,
    #[serde(rename = "@hasRevisionMark", default)]
    pub has_revision_mark: bool,
    #[serde(rename = "$value")]
    pub text: String,
}

// ---------------------------------------------------------
// 3. Conversions between JSON and XML Representations
// ---------------------------------------------------------

impl From<ScriptDocument> for XmlScriptDocument {
    fn from(doc: ScriptDocument) -> Self {
        XmlScriptDocument {
            product_name: "SceneCraft".to_string(),
            version: "1.0".to_string(),
            metadata: XmlScriptMetadata {
                title: doc.metadata.title,
                author: doc.metadata.author,
                draft_color: doc.metadata.draft_color,
                locked: doc.metadata.locked,
            },
            outline: XmlOutlineWrapper {
                cards: doc.outline.into_iter().map(|c| XmlOutlineCard {
                    id: c.id,
                    scene_id: c.scene_id,
                    color: c.color,
                    title: c.title,
                    summary: c.summary,
                }).collect(),
            },
            content: XmlContentWrapper {
                paragraphs: doc.content.into_iter().map(|p| XmlScriptParagraph {
                    id: p.id,
                    element_type: p.element_type,
                    dual_id: p.dual_id,
                    revision_color: p.revision_color,
                    has_revision_mark: p.has_revision_mark,
                    text: p.text,
                }).collect(),
            },
        }
    }
}

impl From<XmlScriptDocument> for ScriptDocument {
    fn from(xml_doc: XmlScriptDocument) -> Self {
        ScriptDocument {
            metadata: ScriptMetadata {
                title: xml_doc.metadata.title,
                author: xml_doc.metadata.author,
                draft_color: xml_doc.metadata.draft_color,
                locked: xml_doc.metadata.locked,
            },
            outline: xml_doc.outline.cards.into_iter().map(|c| OutlineCard {
                id: c.id,
                scene_id: c.scene_id,
                color: c.color,
                title: c.title,
                summary: c.summary,
            }).collect(),
            content: xml_doc.content.paragraphs.into_iter().map(|p| ScriptParagraph {
                id: p.id,
                element_type: p.element_type,
                dual_id: p.dual_id,
                revision_color: p.revision_color,
                has_revision_mark: p.has_revision_mark,
                text: p.text,
            }).collect(),
        }
    }
}

// ---------------------------------------------------------
// 4. Utility & WASM Bindings
// ---------------------------------------------------------

fn generate_uuid() -> String {
    let mut uuid = String::new();
    for i in 0..16 {
        let val = (rand::random::<u8>() % 16) as u32;
        uuid.push_str(&format!("{:x}", val));
        if i == 3 || i == 5 || i == 7 || i == 9 {
            uuid.push('-');
        }
    }
    uuid
}

#[wasm_bindgen]
pub fn parse_fountain(content: &str) -> String {
    let mut paragraphs = Vec::new();
    let lines: Vec<&str> = content.lines().collect();
    let mut i = 0;

    let mut current_element = String::new();
    let mut current_text = Vec::new();

    let flush_element = |paragraphs: &mut Vec<ScriptParagraph>, element_type: &str, text_lines: &[&str]| {
        if text_lines.is_empty() {
            return;
        }
        let merged_text = text_lines.join("\n").trim().to_string();
        if !merged_text.is_empty() {
            paragraphs.push(ScriptParagraph {
                id: generate_uuid(),
                element_type: element_type.to_string(),
                text: merged_text,
                dual_id: None,
                revision_color: None,
                has_revision_mark: false,
            });
        }
    };

    while i < lines.len() {
        let line = lines[i].trim();

        if line.is_empty() {
            if !current_element.is_empty() {
                flush_element(&mut paragraphs, &current_element, &current_text);
                current_element.clear();
                current_text.clear();
            }
            i += 1;
            continue;
        }

        if current_element.is_empty() {
            if line.starts_with("#") {
                let act_title = line.trim_start_matches('#').trim();
                paragraphs.push(ScriptParagraph {
                    id: generate_uuid(),
                    element_type: "ActBreak".to_string(),
                    text: act_title.to_uppercase(),
                    dual_id: None,
                    revision_color: None,
                    has_revision_mark: false,
                });
            } else if line.starts_with("INT.") || line.starts_with("EXT.") || line.starts_with("INT/EXT.") || line.starts_with("EXT/INT.") || line.starts_with(".") {
                let heading = if line.starts_with(".") { &line[1..] } else { line };
                paragraphs.push(ScriptParagraph {
                    id: generate_uuid(),
                    element_type: "SceneHeading".to_string(),
                    text: heading.to_uppercase(),
                    dual_id: None,
                    revision_color: None,
                    has_revision_mark: false,
                });
            } else if line.starts_with("(") && line.ends_with(")") {
                current_element = "Parenthetical".to_string();
                current_text.push(line);
            } else if line.chars().all(|c| c.is_uppercase() || c.is_whitespace() || c.is_numeric() || c.is_ascii_punctuation()) 
                      && i + 1 < lines.len() && !lines[i + 1].trim().is_empty() && !lines[i + 1].trim().starts_with("(") {
                paragraphs.push(ScriptParagraph {
                    id: generate_uuid(),
                    element_type: "Character".to_string(),
                    text: line.to_uppercase(),
                    dual_id: None,
                    revision_color: None,
                    has_revision_mark: false,
                });
                current_element = "Dialogue".to_string();
            } else if line.ends_with("TO:") || line.starts_with("FADE IN:") || line.starts_with("FADE OUT:") {
                paragraphs.push(ScriptParagraph {
                    id: generate_uuid(),
                    element_type: "Transition".to_string(),
                    text: line.to_uppercase(),
                    dual_id: None,
                    revision_color: None,
                    has_revision_mark: false,
                });
            } else {
                current_element = "Action".to_string();
                current_text.push(line);
            }
        } else {
            current_text.push(line);
        }

        i += 1;
    }

    if !current_element.is_empty() {
        flush_element(&mut paragraphs, &current_element, &current_text);
    }

    let doc = ScriptDocument {
        outline: Vec::new(),
        content: paragraphs,
        metadata: ScriptMetadata {
            title: "Untitled Screenplay".to_string(),
            author: "Anonymous".to_string(),
            draft_color: "White".to_string(),
            locked: false,
        },
    };

    serde_json::to_string(&doc).unwrap_or_default()
}

#[wasm_bindgen]
pub fn parse_scx(xml_content: &str) -> String {
    match quick_xml::de::from_str::<XmlScriptDocument>(xml_content) {
        Ok(xml_doc) => {
            let doc: ScriptDocument = xml_doc.into();
            serde_json::to_string(&doc).unwrap_or_default()
        }
        Err(e) => {
            format!(r#"{{"error": "Failed to parse XML: {:?}"}}"#, e)
        }
    }
}

#[wasm_bindgen]
pub fn compile_scx(json_content: &str) -> String {
    match serde_json::from_str::<ScriptDocument>(json_content) {
        Ok(doc) => {
            let xml_doc: XmlScriptDocument = doc.into();
            match quick_xml::se::to_string(&xml_doc) {
                Ok(xml) => format!(r#"<?xml version="1.0" encoding="UTF-8"?>
{}"#, xml),
                Err(e) => format!(r#"{{"error": "Error compiling XML: {:?}"}}"#, e),
            }
        }
        Err(e) => format!(r#"{{"error": "Error parsing JSON: {:?}"}}"#, e),
    }
}

#[wasm_bindgen]
pub fn generate_pdf(json_content: &str, watermark_text: &str) -> Vec<u8> {
    use printpdf::*;
    
    let doc_res = serde_json::from_str::<ScriptDocument>(json_content);
    if doc_res.is_err() {
        return Vec::new();
    }
    let doc_data = doc_res.unwrap();
    
    let mut doc = PdfDocument::new("Screenplay Export");
    
    let page1 = PdfPage::new(Mm(215.9), Mm(279.4), vec![
        Op::StartTextSection,
        Op::SetFont { font: PdfFontHandle::Builtin(BuiltinFont::Courier), size: Pt(12.0) },
        Op::SetTextCursor { pos: Point::new(Mm(40.0).into(), Mm(180.0).into()) },
        Op::ShowText { items: vec![TextItem::Text(doc_data.metadata.title)] },
        Op::EndTextSection,
        
        Op::StartTextSection,
        Op::SetFont { font: PdfFontHandle::Builtin(BuiltinFont::Courier), size: Pt(12.0) },
        Op::SetTextCursor { pos: Point::new(Mm(40.0).into(), Mm(150.0).into()) },
        Op::ShowText { items: vec![TextItem::Text(format!("by {}", doc_data.metadata.author))] },
        Op::EndTextSection,
        
        Op::StartTextSection,
        Op::SetFont { font: PdfFontHandle::Builtin(BuiltinFont::Courier), size: Pt(48.0) },
        Op::SetTextCursor { pos: Point::new(Mm(20.0).into(), Mm(100.0).into()) },
        Op::ShowText { items: vec![TextItem::Text(watermark_text.to_string())] },
        Op::EndTextSection,
    ]);
    
    doc.pages.push(page1);
    doc.save(&PdfSaveOptions::default(), &mut Vec::new())
}

// ---------------------------------------------------------
// 5. Unit Tests
// ---------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_fountain_parsing() {
        let fountain = "# ACT I: THE DEPARTURE\n\nINT. COFFEE SHOP - DAY\n\nA writer is typing away.\n\nWRITER\nHello World!";
        let json_res = parse_fountain(fountain);
        let doc: ScriptDocument = serde_json::from_str(&json_res).unwrap();
        
        assert_eq!(doc.content.len(), 5);
        assert_eq!(doc.content[0].element_type, "ActBreak");
        assert_eq!(doc.content[0].text, "ACT I: THE DEPARTURE");
        assert_eq!(doc.content[1].element_type, "SceneHeading");
        assert_eq!(doc.content[1].text, "INT. COFFEE SHOP - DAY");
        assert_eq!(doc.content[2].element_type, "Action");
        assert_eq!(doc.content[3].element_type, "Character");
        assert_eq!(doc.content[3].text, "WRITER");
        assert_eq!(doc.content[4].element_type, "Dialogue");
        assert_eq!(doc.content[4].text, "Hello World!");
    }

    #[test]
    fn test_xml_roundtrip() {
        let original_doc = ScriptDocument {
            outline: vec![
                OutlineCard {
                    id: "card-1".to_string(),
                    scene_id: "scene-1".to_string(),
                    title: "Opening Scene".to_string(),
                    summary: "This is a summary".to_string(),
                    color: "#f87171".to_string(),
                }
            ],
            content: vec![
                ScriptParagraph {
                    id: "p-1".to_string(),
                    element_type: "SceneHeading".to_string(),
                    text: "INT. HOUSE - NIGHT".to_string(),
                    dual_id: None,
                    revision_color: Some("blue".to_string()),
                    has_revision_mark: true,
                }
            ],
            metadata: ScriptMetadata {
                title: "Test Script".to_string(),
                author: "Tester".to_string(),
                draft_color: "Blue".to_string(),
                locked: false,
            },
        };

        let json = serde_json::to_string(&original_doc).unwrap();
        let xml = compile_scx(&json);
        
        // Assert XML contains key nodes
        assert!(xml.contains("<SceneCraft productName=\"SceneCraft\" version=\"1.0\">"));
        assert!(xml.contains("<Metadata><Title>Test Script</Title><Author>Tester</Author><DraftColor>Blue</DraftColor><Locked>false</Locked></Metadata>"));
        assert!(xml.contains("<OutlineCard id=\"card-1\" sceneId=\"scene-1\" color=\"#f87171\"><Title>Opening Scene</Title><Summary>This is a summary</Summary></OutlineCard>"));
        assert!(xml.contains("<Paragraph id=\"p-1\" type=\"SceneHeading\" revisionColor=\"blue\" hasRevisionMark=\"true\">INT. HOUSE - NIGHT</Paragraph>"));

        let parsed_json = parse_scx(&xml);
        let parsed_doc: ScriptDocument = serde_json::from_str(&parsed_json).unwrap();
        
        assert_eq!(parsed_doc, original_doc);
    }
}

