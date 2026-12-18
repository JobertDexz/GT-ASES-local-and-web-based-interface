"""
GT-ASES Config Loader — loads scoring rules and option lists from config.json.
Both the web server and the desktop client read ../server_data/config.json so
that scoring stays in sync across platforms.
"""

import json
import os
import shutil

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# Redirect to the root's server_data directory for sync with Web version
CONFIG_FILE = os.path.abspath(os.path.join(BASE_DIR, "..", "server_data", "config.json"))
TEMPLATE_FILE = os.path.join(BASE_DIR, "config.json")

_cache = None


def load_config():
    global _cache
    if _cache is not None:
        return _cache
    # Ensure the shared server_data directory exists for desktop mode
    os.makedirs(os.path.dirname(CONFIG_FILE), exist_ok=True)
    if not os.path.exists(CONFIG_FILE):
        _generate_default()
    with open(CONFIG_FILE, "r", encoding="utf-8") as f:
        _cache = json.load(f)
    return _cache


def reload_config():
    global _cache
    _cache = None
    return load_config()


def _generate_default():
    # Prefer the bundled full template so desktop-first setups keep position
    # relevance scoring identical to the web server defaults.
    if os.path.exists(TEMPLATE_FILE):
        shutil.copyfile(TEMPLATE_FILE, CONFIG_FILE)
        return
    default = {
        "EDU_SCORES": {"High School": 10, "Vocational": 20, "Bachelor's": 40,
                       "Master's": 55, "Doctorate": 70},
        "EXP_SCORES": {"0 years": 0, "1-2 years": 10, "3-5 years": 20,
                       "6-10 years": 30, "10+ years": 40},
        "SKILL_PTS": 5, "CERT_PTS": 5,
        "QUALIFIED_MIN": 80, "FOR_REVIEW_MIN": 50,
        "POSITIONS": ["Junior Software Developer", "Network Engineer",
                      "IT Support Specialist", "Cybersecurity Analyst",
                      "Database Administrator", "Systems Analyst",
                      "Project Manager (IT)"],
        "SKILLS_LIST": ["Python", "Java", "C++", "JavaScript", "HTML/CSS",
                        "SQL", "Networking", "Cybersecurity", "Database Admin",
                        "Web Development", "Mobile Development", "Cloud Computing",
                        "Machine Learning", "Data Analysis", "System Administration"],
        "CERTS_LIST": ["CCNA", "CompTIA A+", "CompTIA Security+", "AWS Certified",
                       "PMP", "TESDA NC II", "Oracle Certified", "Microsoft Certified",
                       "Google IT Support", "Cisco CCNP"],
        "POSITION_RELEVANCE": {
            "Junior Software Developer": {
                "relevant_skills": ["Python", "Java", "JavaScript", "HTML/CSS", "Web Development", "Mobile Development", "SQL"],
                "relevant_certs": ["Google IT Support", "AWS Certified", "Microsoft Certified"]
            },
            "Network Engineer": {
                "relevant_skills": ["Networking", "Cybersecurity", "System Administration", "Cloud Computing"],
                "relevant_certs": ["CCNA", "Cisco CCNP", "CompTIA Security+"]
            },
            "IT Support Specialist": {
                "relevant_skills": ["Networking", "System Administration", "HTML/CSS", "Cybersecurity"],
                "relevant_certs": ["CompTIA A+", "Google IT Support", "TESDA NC II"]
            },
            "Cybersecurity Analyst": {
                "relevant_skills": ["Cybersecurity", "Networking", "Python", "Cloud Computing"],
                "relevant_certs": ["CompTIA Security+", "CCNA", "Cisco CCNP"]
            },
            "Database Administrator": {
                "relevant_skills": ["SQL", "Database Admin", "Python", "Data Analysis"],
                "relevant_certs": ["Oracle Certified", "Microsoft Certified", "AWS Certified"]
            },
            "Systems Analyst": {
                "relevant_skills": ["SQL", "Data Analysis", "Python", "Web Development", "System Administration"],
                "relevant_certs": ["Microsoft Certified", "AWS Certified", "PMP"]
            },
            "Project Manager (IT)": {
                "relevant_skills": ["Data Analysis", "Cloud Computing", "System Administration"],
                "relevant_certs": ["PMP", "AWS Certified", "Microsoft Certified"]
            }
        }
    }
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(default, f, indent=2)


# Convenience accessors
def get_edu_scores():
    return load_config()["EDU_SCORES"]

def get_exp_scores():
    return load_config()["EXP_SCORES"]

def get_skill_pts():
    return load_config()["SKILL_PTS"]

def get_cert_pts():
    return load_config()["CERT_PTS"]

def get_qualified_min():
    return load_config()["QUALIFIED_MIN"]

def get_for_review_min():
    return load_config()["FOR_REVIEW_MIN"]

def get_positions():
    return load_config()["POSITIONS"]

def get_skills_list():
    return load_config()["SKILLS_LIST"]

def get_certs_list():
    return load_config()["CERTS_LIST"]

def get_education_levels():
    return list(load_config()["EDU_SCORES"].keys())

def get_experience_levels():
    return list(load_config()["EXP_SCORES"].keys())

def get_position_relevance():
    return load_config().get("POSITION_RELEVANCE", {})
