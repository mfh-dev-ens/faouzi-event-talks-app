import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template
import os

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        xml_data = response.text
    except Exception as e:
        print(f"Error fetching feed: {e}")
        return []

    try:
        namespaces = {'ns': 'http://www.w3.org/2005/Atom'}
        root = ET.fromstring(xml_data.encode('utf-8'))
        
        entries = []
        for entry in root.findall('ns:entry', namespaces):
            date_str = entry.find('ns:title', namespaces).text.strip()
            updated_str = entry.find('ns:updated', namespaces).text.strip()
            
            link_elem = entry.find("ns:link[@rel='alternate']", namespaces)
            if link_elem is None:
                link_elem = entry.find("ns:link", namespaces)
            link_href = link_elem.attrib.get('href', '') if link_elem is not None else ''
            
            content_elem = entry.find('ns:content', namespaces)
            content_html = content_elem.text if content_elem is not None else ''
            
            if content_html:
                soup = BeautifulSoup(content_html, 'html.parser')
                
                current_type = None
                current_content = []
                
                def get_html_content(elements):
                    return "".join(str(el) for el in elements).strip()
                
                updates = []
                
                for child in soup.contents:
                    # Treat NavigableString and Tag differently, tag name check is safe
                    if hasattr(child, 'name') and child.name == 'h3':
                        if current_type and current_content:
                            updates.append({
                                'type': current_type,
                                'content': get_html_content(current_content)
                            })
                        current_type = child.get_text().strip()
                        current_content = []
                    elif current_type:
                        current_content.append(child)
                
                if current_type and current_content:
                    updates.append({
                        'type': current_type,
                        'content': get_html_content(current_content)
                    })
                
                if not updates and soup.get_text().strip():
                    updates.append({
                        'type': 'General',
                        'content': str(soup)
                    })
                
                for idx, update in enumerate(updates):
                    update_type = update['type']
                    # Some updates might have empty content due to extra whitespaces, filter them out
                    content_text = BeautifulSoup(update['content'], 'html.parser').get_text().strip()
                    if not content_text:
                        continue
                        
                    update_id = f"{updated_str.replace(':', '_')}_{idx}"
                    
                    entries.append({
                        'id': update_id,
                        'date': date_str,
                        'updated': updated_str,
                        'link': link_href,
                        'type': update_type,
                        'content': update['content']
                    })
            else:
                entries.append({
                    'id': f"{updated_str.replace(':', '_')}_0",
                    'date': date_str,
                    'updated': updated_str,
                    'link': link_href,
                    'type': 'General',
                    'content': 'No details available.'
                })
        return entries
    except Exception as e:
        print(f"Error parsing feed: {e}")
        return []

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    releases = fetch_and_parse_feed()
    return jsonify(releases)

if __name__ == '__main__':
    # Allow running on a different port or debug mode
    app.run(debug=True, host='127.0.0.1', port=5000)
