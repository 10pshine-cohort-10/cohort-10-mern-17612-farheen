type Props = {
    busy: boolean;
    isEditing: boolean;
    onCancel: () => void;
};

export function EditorNotice({message}: {message: string}) {
    return message ? <p className="error" role="alert">{message}</p> : null;
}

function EditorActions({busy, isEditing, onCancel}: Props) {
    return (
        <>
            <button className="link small" type="button" onClick={onCancel} disabled={busy}>Back</button>
            <div className="actions">
                <button className="btn solid" type="submit" disabled={busy}>
                    {busy ? "Saving..." : isEditing ? "Save changes" : "Save"}
                </button>
                <button className="btn" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
            </div>
        </>
    );
}
export default EditorActions;
