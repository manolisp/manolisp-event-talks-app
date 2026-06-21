from flask import Flask, jsonify, render_template, request
import urllib.request
import xml.etree.ElementTree as ET
import re
import time
from datetime import datetime

app = Flask(__name__)

# In-memory cache for parsed release notes
feed_cache = {
    "data": None,
    "last_fetched": 0,
    "expires_in": 600  # 10 minutes cache
}

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_html_tags(html_str):
    """Remove HTML tags to make a clean plain-text version for tweeting."""
    if not html_str:
        return ""
    # Replace common HTML breaks/paragraphs with spaces
    s = html_str.replace('<p>', ' ').replace('</p>', ' ').replace('<br/>', ' ').replace('<br>', ' ')
    # Strip all other HTML tags
    s = re.sub(r'<[^>]+>', '', s)
    # Decode XML entities if any (like &amp;, &lt;, &gt;, &quot;)
    import html
    s = html.unescape(s)
    # Clean up whitespace
    return ' '.join(s.split())

def fetch_and_parse_feed(force_refresh=False):
    """Fetch the feed XML, parse it, and return structured updates."""
    global feed_cache
    now = time.time()
    
    # Return cache if available and not expired (unless forced)
    if not force_refresh and feed_cache["data"] is not None:
        if now - feed_cache["last_fetched"] < feed_cache["expires_in"]:
            return feed_cache["data"], feed_cache["last_fetched"]

    try:
        # Fetch the XML feed
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
            
        root = ET.fromstring(xml_data)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        entries = root.findall('atom:entry', ns)
        
        parsed_updates = []
        for entry in entries:
            date_str = entry.find('atom:title', ns).text.strip()
            # Atom updated date
            updated_elem = entry.find('atom:updated', ns)
            updated_iso = updated_elem.text.strip() if updated_elem is not None else ""
            
            link_elem = entry.find('atom:link', ns)
            link = link_elem.attrib.get('href', '').strip() if link_elem is not None else ""
            
            content_elem = entry.find('atom:content', ns)
            content_html = content_elem.text if content_elem is not None else ""
            
            if not content_html:
                continue
                
            # Each entry (day) can have multiple sections separated by <h3>
            parts = content_html.split('<h3>')
            for part in parts:
                if '</h3>' in part:
                    update_type, body = part.split('</h3>', 1)
                    update_type = update_type.strip()
                    body = body.strip()
                    
                    plain_text = clean_html_tags(body)
                    
                    # Generate a clean short headline for tweeting
                    # Let's truncate plain text nicely for a preview
                    headline = plain_text[:80] + "..." if len(plain_text) > 80 else plain_text
                    
                    # Try parsing date to standard format for sorting/formatting
                    try:
                        # Feed date format is usually like "June 17, 2026" or "June 17 2026"
                        # Strip comma and convert
                        clean_date_str = date_str.replace(',', '')
                        dt = datetime.strptime(clean_date_str, "%B %d %Y")
                        formatted_date = dt.strftime("%Y-%m-%d")
                        display_date = dt.strftime("%b %d, %Y")
                    except Exception:
                        formatted_date = updated_iso[:10] if updated_iso else ""
                        display_date = date_str
                        
                    parsed_updates.append({
                        'date_raw': date_str,
                        'date_iso': formatted_date,
                        'date_display': display_date,
                        'link': link,
                        'type': update_type,
                        'html': body,
                        'text': plain_text,
                        'headline': headline
                    })
        
        # Cache the results
        feed_cache["data"] = parsed_updates
        feed_cache["last_fetched"] = now
        return parsed_updates, now
        
    except Exception as e:
        # In case of failure, return stale cache if available, or raise error
        if feed_cache["data"] is not None:
            return feed_cache["data"], feed_cache["last_fetched"]
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        updates, last_fetched_time = fetch_and_parse_feed(force_refresh=force_refresh)
        
        # Convert timestamp to ISO format string
        dt_fetched = datetime.fromtimestamp(last_fetched_time)
        fetched_str = dt_fetched.strftime("%Y-%m-%d %H:%M:%S")
        
        return jsonify({
            'success': True,
            'updates': updates,
            'last_fetched': fetched_str,
            'cache_age_seconds': int(time.time() - last_fetched_time)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)
