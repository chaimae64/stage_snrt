import pandas as pd

EXCEL_PATH = "../../data/excel/meta_data.xlsx"

def get_metadata_for_file(filename):
    try:
        df = pd.read_excel(EXCEL_PATH)
        row = df[df['soundfile_name'] == filename]
        if row.empty:
            return None
        return row.iloc[0].to_dict()
    except Exception as e:
        print("[ERROR] Erreur de lecture Excel :", e)
        return None
